import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { CHUNK, CONFIRMATIONS, DEPLOY, openWindow, type History } from './history'

/**
 * Next's data cache, in memory, as `unstable_cache` behaves: an entry per key
 * parts and arguments, never written for a failed read. `expire` ends an
 * entry's revalidate window: the next read returns it stale at once and
 * refreshes it in the background, keeping the old value if that fails. Like
 * Next across requests, it does not dedupe those refreshes itself.
 */
const cache = vi.hoisted(() => {
  const store = new Map<string, unknown>()
  const stale = new Set<string>()
  const refreshes: Promise<unknown>[] = []
  return {
    store,
    unstable_cache<A extends unknown[], R>(fn: (...args: A) => Promise<R>, parts: string[]) {
      return async (...args: A): Promise<R> => {
        const key = JSON.stringify([parts, args])
        if (store.has(key)) {
          if (stale.has(key))
            refreshes.push(
              fn(...args).then(
                (value) => {
                  store.set(key, value)
                  stale.delete(key)
                },
                () => {}
              )
            )
          return store.get(key) as R
        }
        const value = await fn(...args)
        store.set(key, value)
        return value
      }
    },
    expire(part: string) {
      for (const key of store.keys()) if (key.includes(part)) stale.add(key)
    },
    /** Waits for every background refresh started so far. */
    settle: () => Promise.all(refreshes.splice(0)),
    reset() {
      store.clear()
      stale.clear()
      refreshes.length = 0
    },
  }
})
vi.mock('next/cache', () => ({ unstable_cache: cache.unstable_cache }))

const KEY = 'test-rpcman-key-do-not-log'
const TOKEN = '0xff56cc6b1e6ded347aa0b7676c85ab0b3d08b0fa'
const TOPICS = [
  '0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef',
  '0x000000000000000000000000189a5caf060b94961f0d4f3e56ad0d678ebb6c12',
  '0x000000000000000000000000000000000000000000000000000000000000dead',
]
const word = (n: number | bigint) => '0x' + BigInt(n).toString(16).padStart(64, '0')
const hex = (n: number) => '0x' + n.toString(16)
/** The route's wait after a failed read (`FAIL_COOLDOWN_MS`). */
const COOLDOWN = 30_000
/** Base units per ORBS. */
const WEI = BigInt(10) ** BigInt(18)

type Burn = { block: number; orbs: number; time: number }

/**
 * A chain for the stand-in rpcman: its head, its burns, and per-method call
 * counts. `blockHash` can be changed to stage a reorg between the two reads.
 */
function chain(head: number, burns: Burn[]) {
  const calls: Record<string, number> = {}
  const state = {
    head,
    burns,
    calls,
    urls: [] as string[],
    blockHash: (block: number) => word(block),
    fail: null as null | (() => Response | Promise<Response>),
    /** While set, every read waits for it: a slow upstream. */
    hold: null as null | Promise<void>,
  }
  vi.stubGlobal('fetch', async (input: string, init: RequestInit) => {
    state.urls.push(String(input))
    if (state.hold) await state.hold
    if (state.fail) return state.fail()
    const { id, method, params } = JSON.parse(String(init.body)) as { id: number; method: string; params: unknown[] }
    calls[method] = (calls[method] ?? 0) + 1
    const reply = (result: unknown) => Response.json({ jsonrpc: '2.0', id, result })
    if (method === 'eth_blockNumber') return reply(hex(state.head))
    if (method === 'eth_getLogs') {
      const { fromBlock, toBlock } = params[0] as { fromBlock: string; toBlock: string }
      const [from, to] = [parseInt(fromBlock, 16), parseInt(toBlock, 16)]
      return reply(
        state.burns
          .filter((b) => b.block >= from && b.block <= to)
          .map((b) => ({
            address: TOKEN,
            topics: TOPICS,
            data: word(BigInt(b.orbs) * WEI),
            blockNumber: hex(b.block),
            blockHash: word(b.block),
            transactionHash: word(b.block + 1),
            logIndex: '0x3',
            removed: false,
          }))
      )
    }
    if (method === 'eth_getBlockByNumber') {
      const block = parseInt(params[0] as string, 16)
      const burn = state.burns.find((b) => b.block === block)
      return reply({ hash: state.blockHash(block), timestamp: hex(Math.floor((burn?.time ?? 0) / 1000)) })
    }
    return Response.json({ jsonrpc: '2.0', id, error: { code: -32601, message: 'no' } })
  })
  return state
}

const sameOrigin = () =>
  new Request('https://www.orbs.com/api/oip10-burn/history/', { headers: { 'sec-fetch-site': 'same-origin' } })

/** Three final windows, then the open one the head is in. */
const HEAD = DEPLOY + 3 * CHUNK + 500
const BURNS: Burn[] = [
  { block: DEPLOY + 100, orbs: 11_690_081, time: Date.UTC(2026, 10, 25, 9) },
  { block: DEPLOY + 2 * CHUNK + 7, orbs: 10_840_051, time: Date.UTC(2026, 11, 2, 9) },
  { block: DEPLOY + 3 * CHUNK + 50, orbs: 9_000_000, time: Date.UTC(2026, 11, 9, 9) },
]

async function route() {
  vi.resetModules()
  return import('./route')
}

beforeEach(() => {
  cache.reset()
  vi.stubEnv('RPCMAN_KEY', KEY)
})

afterEach(() => {
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
  vi.restoreAllMocks()
  vi.useRealTimers()
})

describe('openWindow', () => {
  it('counts a window final once its last block is CONFIRMATIONS below the head', () => {
    expect(openWindow(DEPLOY)).toBe(0)
    expect(openWindow(DEPLOY + CHUNK + CONFIRMATIONS - 2)).toBe(0)
    expect(openWindow(DEPLOY + CHUNK + CONFIRMATIONS - 1)).toBe(1)
    expect(openWindow(HEAD)).toBe(3)
  })
})

describe('GET /api/oip10-burn/history', () => {
  it('serves every burn in chain order with its block time, CDN cached and varying on Sec-Fetch-Site', async () => {
    chain(HEAD, BURNS)
    const { GET } = await route()

    const res = await GET(sameOrigin())
    expect(res.status).toBe(200)
    expect(res.headers.get('cache-control')).toBe('public, s-maxage=300, stale-while-revalidate=600')
    expect(res.headers.get('vary')).toBe('Sec-Fetch-Site')
    const body = (await res.json()) as History
    expect(body.head).toBe(HEAD)
    expect(body.logs.map((l) => parseInt(l.blockNumber, 16))).toEqual(BURNS.map((b) => b.block))
    expect(body.logs.map((l) => Number(BigInt(l.data) / WEI))).toEqual(BURNS.map((b) => b.orbs))
    expect(Object.values(body.ts)).toEqual(BURNS.map((b) => b.time))
    // The page gets the fields it validates, not the server's block hashes.
    expect(Object.keys(body.logs[0]).sort()).toEqual(['blockNumber', 'data', 'logIndex', 'transactionHash'])
    expect(JSON.stringify(body)).not.toContain(KEY)
  })

  it('reads final windows and block times once, and only the tail when its window ends', async () => {
    const rpc = chain(HEAD, BURNS)
    const { GET } = await route()

    await GET(sameOrigin())
    // One head, three final windows plus the open one, one time per burn block.
    expect(rpc.calls).toEqual({ eth_blockNumber: 1, eth_getLogs: 4, eth_getBlockByNumber: 3 })

    await GET(sameOrigin())
    expect(rpc.calls).toEqual({ eth_blockNumber: 1, eth_getLogs: 4, eth_getBlockByNumber: 3 })

    // The tail's revalidate window ends and the head has moved on, with a new burn.
    rpc.head = HEAD + 300
    rpc.burns = [...BURNS, { block: HEAD + 200, orbs: 8_000_000, time: Date.UTC(2026, 11, 14, 9) }]
    cache.expire('oip10-burn-tail')
    // That request is answered from the stale tail while it refreshes.
    expect(((await (await GET(sameOrigin())).json()) as History).head).toBe(HEAD)
    await cache.settle()
    const body = (await (await GET(sameOrigin())).json()) as History
    // The refresh reads the head, the open window, and the times of both burns in it.
    expect(rpc.calls).toEqual({ eth_blockNumber: 2, eth_getLogs: 5, eth_getBlockByNumber: 5 })
    expect(body.head).toBe(HEAD + 300)
    expect(body.logs).toHaveLength(4)
  })

  it('starts one tail refresh however many requests find it stale', async () => {
    const rpc = chain(HEAD, BURNS)
    const { GET } = await route()
    await GET(sameOrigin())

    rpc.head = HEAD + 300
    let release = () => {}
    rpc.hold = new Promise((resolve) => (release = resolve))
    cache.expire('oip10-burn-tail')
    // Sequential, so the request-level share has cleared between them, and
    // all while the first refresh is still waiting on the upstream.
    for (let i = 0; i < 5; i++) expect((await GET(sameOrigin())).status).toBe(200)
    rpc.hold = null
    release()
    await cache.settle()
    expect(rpc.calls.eth_blockNumber).toBe(2)
    expect(rpc.calls.eth_getLogs).toBe(5)
  })

  it('shares one read between concurrent requests', async () => {
    const rpc = chain(HEAD, BURNS)
    const { GET } = await route()

    const all = await Promise.all([GET(sameOrigin()), GET(sameOrigin()), GET(sameOrigin())])
    expect(all.map((r) => r.status)).toEqual([200, 200, 200])
    expect(rpc.calls).toEqual({ eth_blockNumber: 1, eth_getLogs: 4, eth_getBlockByNumber: 3 })
  })

  it('keeps the key on the server and out of every cache key', async () => {
    const rpc = chain(HEAD, BURNS)
    const { GET } = await route()

    await GET(sameOrigin())
    expect(rpc.urls.every((u) => u.startsWith('https://rpcman.orbs.network/rpc?key=' + KEY + '&chainId=1'))).toBe(true)
    expect(cache.store.size).toBeGreaterThan(0)
    expect([...cache.store.keys()].some((k) => k.includes(KEY))).toBe(false)
  })

  it('refuses a cross-site request before reading anything', async () => {
    const rpc = chain(HEAD, BURNS)
    const { GET } = await route()

    const res = await GET(
      new Request('https://www.orbs.com/api/oip10-burn/history/', { headers: { 'sec-fetch-site': 'cross-site' } })
    )
    expect(res.status).toBe(403)
    expect(res.headers.get('cache-control')).toBe('no-store')
    expect(rpc.urls).toEqual([])
  })

  it('answers 503 without a key, reading nothing', async () => {
    vi.stubEnv('RPCMAN_KEY', '')
    const rpc = chain(HEAD, BURNS)
    const { GET } = await route()

    const res = await GET(sameOrigin())
    expect(res.status).toBe(503)
    expect(res.headers.get('cache-control')).toBe('no-store')
    expect(rpc.urls).toEqual([])
  })

  it('answers 502 no-store when rpcman fails, logs no key, and caches nothing', async () => {
    vi.useFakeTimers()
    const logged = vi.spyOn(console, 'error').mockImplementation(() => {})
    const rpc = chain(HEAD, BURNS)
    // A thrown error naming the URL, as a fetch failure may: the key must not reach the log.
    rpc.fail = () => {
      throw new TypeError(`fetch failed: https://rpcman.orbs.network/rpc?key=${KEY}`)
    }
    const { GET } = await route()

    const pending = GET(sameOrigin())
    await vi.runAllTimersAsync()
    const res = await pending
    expect(res.status).toBe(502)
    expect(res.headers.get('cache-control')).toBe('no-store')
    expect(await res.json()).toEqual({ error: 'Burn history is unavailable' })
    expect(logged).toHaveBeenCalledWith('oip10-burn history: read failed:', 'eth_blockNumber: unreachable')
    expect(JSON.stringify(logged.mock.calls)).not.toContain(KEY)
    expect(cache.store.size).toBe(0)

    // For the cooldown after a failure, requests fail without reading.
    const tried = rpc.urls.length
    for (let i = 0; i < 5; i++) expect((await GET(sameOrigin())).status).toBe(502)
    expect(rpc.urls).toHaveLength(tried)
    expect(logged).toHaveBeenLastCalledWith('oip10-burn history: read failed:', 'tail: waiting after a failed read')

    // An HTTP error says only its status.
    vi.advanceTimersByTime(COOLDOWN)
    rpc.fail = () => new Response('quota', { status: 429 })
    const again = GET(sameOrigin())
    await vi.runAllTimersAsync()
    expect((await again).status).toBe(502)
    expect(logged).toHaveBeenLastCalledWith('oip10-burn history: read failed:', 'eth_blockNumber: HTTP 429')

    // Recovered upstream, the next request after the cooldown reads afresh.
    vi.advanceTimersByTime(COOLDOWN)
    rpc.fail = null
    expect((await GET(sameOrigin())).status).toBe(200)
  })

  it.each([
    ['the tail', 2, 'tail'],
    ['a final window', 0, 'window'],
  ])('caches neither %s nor its times when a block changed under its log', async (_, index, part) => {
    vi.useFakeTimers()
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const rpc = chain(HEAD, BURNS)
    const moved = BURNS[index].block
    rpc.blockHash = (block) => (block === moved ? word(1) : word(block))
    const { GET } = await route()

    const pending = GET(sameOrigin())
    await vi.runAllTimersAsync()
    expect((await pending).status).toBe(502)
    // Window 0 holds the first burn; the tail holds the last.
    expect([...cache.store.keys()].some(part === 'tail' ? (k) => k.includes('tail') : holdsWindow(0))).toBe(false)

    // The node catches up: after the cooldown, the range is read again.
    vi.advanceTimersByTime(COOLDOWN)
    rpc.blockHash = (block) => word(block)
    const res = await GET(sameOrigin())
    expect(res.status).toBe(200)
    expect(((await res.json()) as History).ts[hex(moved)]).toBe(BURNS[index].time)
  })

  it('caches no block time the page would refuse', async () => {
    vi.useFakeTimers()
    const logged = vi.spyOn(console, 'error').mockImplementation(() => {})
    const rpc = chain(HEAD, [{ ...BURNS[0], time: 0 }, ...BURNS.slice(1)])
    const { GET } = await route()

    expect((await GET(sameOrigin())).status).toBe(502)
    expect(logged).toHaveBeenLastCalledWith('oip10-burn history: read failed:', 'bad block time')
    expect([...cache.store.keys()].some(holdsWindow(0))).toBe(false)

    vi.advanceTimersByTime(COOLDOWN)
    rpc.burns = BURNS
    const res = await GET(sameOrigin())
    expect(((await res.json()) as History).ts[hex(BURNS[0].block)]).toBe(BURNS[0].time)
  })

  it('keeps the last good tail when a reorg breaks its refresh, and takes the next good one', async () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    const rpc = chain(HEAD, BURNS)
    const { GET } = await route()
    await GET(sameOrigin())

    // A new burn near the head, reorged between the refresh's log and block reads.
    const fresh = HEAD + 200
    rpc.head = HEAD + 300
    rpc.burns = [...BURNS, { block: fresh, orbs: 8_000_000, time: Date.UTC(2026, 11, 14, 9) }]
    rpc.blockHash = (block) => (block === fresh ? word(1) : word(block))
    cache.expire('oip10-burn-tail')
    expect((await GET(sameOrigin())).status).toBe(200)
    await cache.settle()
    // Within the cooldown, the stale tail is served and not read again.
    const reads = rpc.calls.eth_blockNumber
    const kept = (await (await GET(sameOrigin())).json()) as History
    await cache.settle()
    expect(kept.head).toBe(HEAD)
    expect(kept.logs).toHaveLength(BURNS.length)
    expect(rpc.calls.eth_blockNumber).toBe(reads)

    // The chain settles, and the first request after the cooldown refreshes the tail.
    vi.setSystemTime(Date.now() + COOLDOWN)
    rpc.blockHash = (block) => word(block)
    expect(((await (await GET(sameOrigin())).json()) as History).head).toBe(HEAD)
    await cache.settle()
    const body = (await (await GET(sameOrigin())).json()) as History
    expect(body.head).toBe(HEAD + 300)
    expect(body.ts[hex(fresh)]).toBe(Date.UTC(2026, 11, 14, 9))
  })

  it('drops logs the page would not count: another token, another sender, or removed', async () => {
    const rpc = chain(HEAD, BURNS)
    const real = globalThis.fetch
    vi.stubGlobal('fetch', async (input: string, init: RequestInit) => {
      const res = await real(input, init)
      const { method } = JSON.parse(String(init.body)) as { method: string }
      if (method !== 'eth_getLogs') return res
      const json = (await res.json()) as { id: number; result: Record<string, unknown>[] }
      const extra = json.result.flatMap((l) => [
        { ...l, address: '0x' + '1'.repeat(40) },
        { ...l, topics: [TOPICS[0], word(7), TOPICS[2]] },
        { ...l, removed: true },
      ])
      return Response.json({ ...json, result: [...json.result, ...extra] })
    })
    const { GET } = await route()

    const body = (await (await GET(sameOrigin())).json()) as History
    expect(body.logs).toHaveLength(BURNS.length)
    expect(rpc.calls.eth_getLogs).toBe(4)
  })

  it.each([
    ['a log from outside the range it was asked for', 'log outside its range'],
    ['the same log twice', 'duplicate log'],
  ])('fails rather than caches %s', async (_, reason) => {
    const logged = vi.spyOn(console, 'error').mockImplementation(() => {})
    chain(HEAD, BURNS)
    const real = globalThis.fetch
    vi.stubGlobal('fetch', async (input: string, init: RequestInit) => {
      const res = await real(input, init)
      const { method, params } = JSON.parse(String(init.body)) as { method: string; params: { fromBlock: string }[] }
      // Window 1 has no burns; serve it window 0's, or window 0 its own twice.
      const target = reason === 'duplicate log' ? DEPLOY : DEPLOY + CHUNK
      if (method !== 'eth_getLogs' || parseInt(params[0].fromBlock, 16) !== target) return res
      const json = (await res.json()) as { id: number; result: Record<string, unknown>[] }
      const first = (await (await real(input, { ...init, body: windowZero(json.id) })).json()) as typeof json
      return Response.json({ ...json, result: [...json.result, ...first.result] })
    })
    const { GET } = await route()

    expect((await GET(sameOrigin())).status).toBe(502)
    expect(logged).toHaveBeenLastCalledWith('oip10-burn history: read failed:', reason)
    expect([...cache.store.keys()].some(holdsWindow(reason === 'duplicate log' ? 0 : 1))).toBe(false)
  })

  it('caches final windows a week deep for good, and rereads newer ones daily', async () => {
    const head = DEPLOY + 10 * CHUNK + 500
    const rpc = chain(head, BURNS)
    const { GET } = await route()

    await GET(sameOrigin())
    const keys = [...cache.store.keys()]
    const windows = (part: string) =>
      keys
        .filter((k) => k.includes(part))
        .map((k) => (JSON.parse(k) as [string[], number[]])[1][0])
        .sort((a, b) => a - b)
    expect(windows('"oip10-burn-window-')).toEqual([0, 1, 2])
    expect(windows('"oip10-burn-recent-window-')).toEqual([3, 4, 5, 6, 7, 8, 9])
    expect(rpc.calls.eth_getLogs).toBe(11)

    // A day on, the newer windows are read again in the background; the settled ones are not.
    cache.expire('oip10-burn-recent-window')
    await GET(sameOrigin())
    await cache.settle()
    expect(rpc.calls.eth_getLogs).toBe(18)
  })
})

/** Whether a cache key holds final window `k`, settled or recent. */
const holdsWindow = (k: number) => (key: string) => key.includes('window') && key.endsWith(`[${k}]]`)

/** An `eth_getLogs` body for window 0. */
function windowZero(id: number) {
  const fromBlock = hex(DEPLOY)
  const toBlock = hex(DEPLOY + CHUNK - 1)
  return JSON.stringify({
    jsonrpc: '2.0',
    id,
    method: 'eth_getLogs',
    params: [{ address: TOKEN, fromBlock, toBlock, topics: TOPICS }],
  })
}
