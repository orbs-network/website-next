/**
 * The OIP-10 burn history, read from Ethereum on the server (see `route.ts`).
 *
 * The same reads the burn tracker made in the browser on every visit
 * (`burn-app.js` before this route): every ORBS transfer from the burn
 * controller to the burn address since the controller was deployed, in
 * 7,200-block `eth_getLogs` windows, plus each burn block's timestamp. The
 * logs come back in the shape the browser already validates, so the page's
 * numbers are computed by the same code from the same data.
 *
 * What makes it cheap is that history does not change once it is final. The
 * scan is cut into fixed windows from the deployment block; a window that ends
 * more than `CONFIRMATIONS` blocks below the head is final, and the route
 * caches it: for a day while it is less than `SETTLED` blocks deep, then for
 * good. Only the open tail (at most two windows) is read again when the head
 * moves, so a refresh costs two or three RPC calls, plus one per burn block
 * still in the tail (a day or two after each burn), however long the program
 * has run.
 */

/** The burn controller's deployment block: nothing to find before it. */
export const DEPLOY = 26470738
/** Blocks per `eth_getLogs` call; the RPC proxy allows no wider. */
export const CHUNK = 7200
/** Depth below the head after which a window counts as final (about 25 minutes, past Ethereum's usual finality). */
export const CONFIRMATIONS = 128
/**
 * Depth below the head after which a final window is cached for good (about a
 * week). Above it a window is reread daily, so a reorg deeper than
 * `CONFIRMATIONS`, possible only while Ethereum's finality stalls, is
 * corrected rather than kept.
 */
export const SETTLED = 7 * CHUNK
/** Parallel RPC calls at most, as the browser used. */
const CONCURRENCY = 4
/** Retries per RPC call, after the first try. */
const RETRIES = 2

const TOKEN = '0xff56cc6b1e6ded347aa0b7676c85ab0b3d08b0fa'
const TRANSFER = '0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef'
const CONTROLLER = '0x000000000000000000000000189a5caf060b94961f0d4f3e56ad0d678ebb6c12'
const BURN = '0x000000000000000000000000000000000000000000000000000000000000dead'
const QUANTITY = /^0x[0-9a-f]{1,16}$/i
const HASH = /^0x[0-9a-f]{64}$/i

/** One JSON-RPC read: resolves with `result`, rejects on any failure. */
export type Rpc = (method: string, params: unknown[]) => Promise<unknown>

/** A burn, as the browser reads it from `eth_getLogs`. */
export type BurnLog = { transactionHash: string; blockNumber: string; logIndex: string; data: string }

/** A burn plus the block hash its timestamp is checked against. Server side only. */
export type ScannedLog = BurnLog & { blockHash: string }

/** What the route serves: the head it read to, every burn up to it, and each burn block's time in ms. */
export type History = { head: number; logs: BurnLog[]; ts: Record<string, number> }

/**
 * A scanned range's burns with each of their blocks' times, read and checked
 * together: a range is cached only once its logs and its blocks agree.
 */
export type Scan = { logs: ScannedLog[]; ts: Record<string, number> }

/** The part read again as the head moves: everything from window `open` to `head`. */
export type Tail = Scan & { head: number; open: number }

export class UpstreamError extends Error {
  override name = 'UpstreamError'
}

const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v)
const toHex = (n: number) => '0x' + n.toString(16)

async function retry<T>(fn: () => Promise<T>): Promise<T> {
  for (let attempt = 0; ; attempt++) {
    try {
      return await fn()
    } catch (err) {
      if (attempt >= RETRIES) throw err
      await new Promise((resolve) => setTimeout(resolve, 300 * 3 ** attempt))
    }
  }
}

/** Runs `tasks` with at most `n` in flight, keeping their order. */
async function limit<T>(tasks: (() => Promise<T>)[], n: number): Promise<T[]> {
  const out: T[] = new Array(tasks.length)
  let next = 0
  const worker = async () => {
    while (next < tasks.length) {
      const k = next++
      out[k] = await tasks[k]()
    }
  }
  await Promise.all(Array.from({ length: Math.min(n, tasks.length) }, worker))
  return out
}

/** The first window that is not final yet at `head`; windows before it never change. */
export function openWindow(head: number): number {
  return Math.max(0, Math.floor((head - CONFIRMATIONS - DEPLOY + 1) / CHUNK))
}

export const windowStart = (k: number) => DEPLOY + k * CHUNK

export async function readHead(rpc: Rpc): Promise<number> {
  const v = await retry(() => rpc('eth_blockNumber', []))
  if (typeof v !== 'string' || !QUANTITY.test(v)) throw new UpstreamError('bad block number')
  const head = parseInt(v, 16)
  if (head < DEPLOY) throw new UpstreamError('head below deployment')
  return head
}

/** A log the browser would keep: the controller's transfer to the burn address, well formed, not removed. */
function burnLog(l: unknown): ScannedLog | null {
  if (!isObj(l)) throw new UpstreamError('bad log')
  const { transactionHash, blockNumber, blockHash, logIndex, data, address, topics, removed } = l
  if (
    typeof transactionHash !== 'string' ||
    !HASH.test(transactionHash) ||
    typeof blockNumber !== 'string' ||
    !QUANTITY.test(blockNumber) ||
    typeof blockHash !== 'string' ||
    !HASH.test(blockHash) ||
    typeof logIndex !== 'string' ||
    !QUANTITY.test(logIndex) ||
    typeof data !== 'string' ||
    !HASH.test(data)
  )
    throw new UpstreamError('bad log')
  const t = Array.isArray(topics) ? topics.map((x) => (typeof x === 'string' ? x.toLowerCase() : '')) : []
  const ours =
    typeof address === 'string' &&
    address.toLowerCase() === TOKEN &&
    t.length === 3 &&
    t[0] === TRANSFER &&
    t[1] === CONTROLLER &&
    t[2] === BURN &&
    removed !== true
  return ours ? { transactionHash, blockNumber, blockHash, logIndex, data } : null
}

/**
 * Every burn in blocks `from` to `to` inclusive, in `CHUNK` windows, in chain
 * order. A log from outside the range, or one served twice, fails the scan:
 * cached, either would be counted twice.
 */
export async function scanRange(rpc: Rpc, from: number, to: number): Promise<ScannedLog[]> {
  const jobs: (() => Promise<unknown[]>)[] = []
  for (let a = from; a <= to; a += CHUNK) {
    const b = Math.min(to, a + CHUNK - 1)
    jobs.push(() =>
      retry(async () => {
        const r = await rpc('eth_getLogs', [
          { address: TOKEN, fromBlock: toHex(a), toBlock: toHex(b), topics: [TRANSFER, CONTROLLER, BURN] },
        ])
        if (!Array.isArray(r)) throw new UpstreamError('bad logs')
        return r
      })
    )
  }
  const logs: ScannedLog[] = []
  for (const batch of await limit(jobs, CONCURRENCY))
    for (const l of batch) {
      const kept = burnLog(l)
      if (!kept) continue
      const block = parseInt(kept.blockNumber, 16)
      if (block < from || block > to) throw new UpstreamError('log outside its range')
      logs.push(kept)
    }
  // One event, one burn: a log served twice would be counted twice.
  logs.sort(chainOrder)
  for (let i = 1; i < logs.length; i++)
    if (chainOrder(logs[i - 1], logs[i]) === 0) throw new UpstreamError('duplicate log')
  return logs
}

const chainOrder = (a: BurnLog, b: BurnLog) =>
  parseInt(a.blockNumber, 16) - parseInt(b.blockNumber, 16) || parseInt(a.logIndex, 16) - parseInt(b.logIndex, 16)

/**
 * Every burn in blocks `from` to `to` and their blocks' times. Each time is
 * checked against the hash its log named, so logs from a block the chain no
 * longer has (a reorg near the head, or a node on a stale fork) fail the scan
 * rather than being cached and failing every request built on them.
 */
async function scanChecked(rpc: Rpc, from: number, to: number): Promise<Scan> {
  const logs = await scanRange(rpc, from, to)
  const blocks = new Map<string, string>()
  for (const l of logs) blocks.set(l.blockNumber, l.blockHash)
  const times = await limit(
    [...blocks].map(
      ([n, h]) =>
        () =>
          blockTime(rpc, n, h)
    ),
    CONCURRENCY
  )
  const ts: Record<string, number> = {}
  ;[...blocks.keys()].forEach((n, i) => (ts[n] = times[i]))
  return { logs, ts }
}

/** Final window `k`. Never changes once final, so the route caches it for good. */
export function scanWindow(rpc: Rpc, k: number): Promise<Scan> {
  return scanChecked(rpc, windowStart(k), windowStart(k + 1) - 1)
}

/** The head and the open windows up to it. */
export async function scanTail(rpc: Rpc): Promise<Tail> {
  const head = await readHead(rpc)
  const open = openWindow(head)
  return { head, open, ...(await scanChecked(rpc, windowStart(open), head)) }
}

/**
 * A block's timestamp in ms, checked against the hash its burn log named, and
 * in the range the page accepts (`parseHistory`), so nothing it would refuse
 * is cached.
 */
export async function blockTime(rpc: Rpc, blockNumber: string, blockHash: string): Promise<number> {
  const block = await retry(() => rpc('eth_getBlockByNumber', [blockNumber, false]))
  if (!isObj(block) || typeof block.timestamp !== 'string' || !QUANTITY.test(block.timestamp))
    throw new UpstreamError('bad block')
  if (typeof block.hash !== 'string' || block.hash.toLowerCase() !== blockHash.toLowerCase())
    throw new UpstreamError('block changed under its log')
  const ms = parseInt(block.timestamp, 16) * 1000
  if (!(ms > 0) || !Number.isSafeInteger(ms)) throw new UpstreamError('bad block time')
  return ms
}

/** The reads `buildHistory` makes, each cached by the route as suits it. */
export type HistorySource = {
  tail: () => Promise<Tail>
  /** Final window `k`, read while the head is at `head`. */
  window: (k: number, head: number) => Promise<Scan>
}

/** Whether final window `k` is `SETTLED` deep at `head`, so caching it for good is safe. */
export const isSettled = (k: number, head: number) => windowStart(k + 1) - 1 <= head - SETTLED

/** The full history: final windows, then the tail, in chain order, with each burn block's time. */
export async function buildHistory(source: HistorySource): Promise<History> {
  const tail = await source.tail()
  const windows = await limit(
    Array.from({ length: tail.open }, (_, k) => () => source.window(k, tail.head)),
    CONCURRENCY
  )
  const ts: Record<string, number> = Object.assign({}, ...windows.map((w) => w.ts), tail.ts)
  const scanned = windows.flatMap((w) => w.logs).concat(tail.logs)
  scanned.sort(chainOrder)
  return {
    head: tail.head,
    logs: scanned.map(({ transactionHash, blockNumber, logIndex, data }) => ({
      transactionHash,
      blockNumber,
      logIndex,
      data,
    })),
    ts,
  }
}
