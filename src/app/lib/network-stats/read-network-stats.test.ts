import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { formatStake, STAKE_FALLBACK } from './format'
import { decodeCommittee, readNetworkStats } from './read-network-stats'

/**
 * The fixtures are real `getCommittee()` return data, read from publicnode
 * at Ethereum block ~26,577,753 on 7 Dec 2026. The sums below were checked
 * against the reference's own decoder (`staking-live.js`) on the same bytes.
 */
const fixture = (chain: string) =>
  readFileSync(join(process.cwd(), `src/app/lib/network-stats/fixtures/committee-${chain}.hex`), 'utf8').trim()
const ETHEREUM = fixture('ethereum')
const POLYGON = fixture('polygon')

const ETH_COMMITTEE = '0x1a4c7891d2d04b2cd413b98bc3283c8d992f5fa7'

/** A JSON-RPC endpoint answering `getCommittee()` per committee address. */
function rpc(byCommittee: Record<string, string>) {
  return vi.fn(async (_url: string, init: RequestInit) => {
    const { params } = JSON.parse(String(init.body))
    const result = byCommittee[params[0].to.toLowerCase()]
    return Response.json(
      result ? { jsonrpc: '2.0', id: 1, result } : { jsonrpc: '2.0', id: 1, error: { message: 'x' } }
    )
  })
}

const BOTH = { [ETH_COMMITTEE]: ETHEREUM, '0x33ce52a7b67cf55781bd3d99e4e234db270df5e4': POLYGON }

beforeEach(() => {
  vi.spyOn(console, 'error').mockImplementation(() => {})
  vi.spyOn(console, 'warn').mockImplementation(() => {})
})

afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('decodeCommittee', () => {
  it('reads the member count and total weight from real return data', () => {
    const eth = decodeCommittee(ETHEREUM)
    expect(eth.size).toBe(21)
    expect(eth.weight / BigInt(10) ** BigInt(15)).toBe(BigInt(995796098105))
    expect(decodeCommittee(POLYGON).size).toBe(22)
  })

  it('refuses data that does not hold together', () => {
    expect(() => decodeCommittee('0x')).toThrow(/not ABI words/)
    // Truncated mid-array: the weights run past the last word.
    expect(() => decodeCommittee(ETHEREUM.slice(0, 2 + 64 * 30))).toThrow(/out of range/)
    // One word short: the last weight is the word just past the end.
    expect(() => decodeCommittee(ETHEREUM.slice(0, 2 + 64 * 46))).toThrow(/out of range/)
    // An empty committee is a broken read, not zero stake.
    expect(() =>
      decodeCommittee('0x' + ['60', '80', 'a0', '0', '0', '0'].map((w) => w.padStart(64, '0')).join(''))
    ).toThrow(/empty/)
  })
})

describe('readNetworkStats', () => {
  it('sums both committees and counts the Ethereum one', async () => {
    vi.stubEnv('RPCMAN_KEY', '')
    vi.stubGlobal('fetch', rpc(BOTH))

    const stats = await readNetworkStats()
    expect(stats).toMatchObject({ stakeBackingElected: 1_189_559_522.474, electedGuardians: 21 })
    expect(formatStake(stats!.stakeBackingElected, 'en')).toBe('1.2B')
    expect(Date.parse(stats!.asOf)).not.toBeNaN()
  })

  it('tries rpcman first when the key is set, then the public RPCs', async () => {
    vi.stubEnv('RPCMAN_KEY', 'secret-key')
    const fetcher = vi.fn(async (url: string, init: RequestInit) =>
      url.startsWith('https://rpcman.') ? new Response('Not allowed', { status: 403 }) : rpc(BOTH)(url, init)
    )
    vi.stubGlobal('fetch', fetcher)

    expect(await readNetworkStats()).not.toBeNull()
    const hosts = fetcher.mock.calls.map(([url]) => new URL(url).host)
    expect(hosts.filter((h) => h === 'rpcman.orbs.network')).toHaveLength(2)
    expect(hosts).toContain('ethereum-rpc.publicnode.com')
    expect(hosts).toContain('polygon-bor-rpc.publicnode.com')
    // Which provider answered is in the logs, without the key.
    const warned = JSON.stringify(vi.mocked(console.warn).mock.calls)
    expect(warned).toContain('chain 137 read via polygon-bor-rpc.publicnode.com; rpcman.orbs.network: HTTP 403')
    expect(warned).not.toContain('secret-key')
  })

  it('gives nothing, never a partial sum, when one chain cannot be read', async () => {
    vi.stubEnv('RPCMAN_KEY', 'secret-key')
    vi.stubGlobal('fetch', rpc({ [ETH_COMMITTEE]: ETHEREUM }))

    expect(await readNetworkStats()).toBeNull()
  })

  it('keeps the rpcman key out of the logs', async () => {
    vi.stubEnv('RPCMAN_KEY', 'secret-key')
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('fetch failed')))

    expect(await readNetworkStats()).toBeNull()
    const logged = JSON.stringify(vi.mocked(console.error).mock.calls)
    expect(logged).toContain('rpcman.orbs.network')
    expect(logged).not.toContain('secret-key')
  })
})

describe('formatStake', () => {
  it('writes the figure the way the copy does', () => {
    expect(formatStake(1_189_559_522, 'en')).toBe('1.2B')
    expect(formatStake(1_189_559_522, 'ko')).toBe('1.2B')
    expect(formatStake(1_189_559_522, 'ja')).toBe('12億')
    expect(formatStake(1_049_000_000, 'en')).toBe('1B')
    expect(formatStake(812_400_000, 'en')).toBe('812M')
  })
})

describe('the fallback figure', () => {
  it('is written per locale, as the reference writes it (#399)', () => {
    expect(formatStake(STAKE_FALLBACK, 'en')).toBe('1.1B')
    expect(formatStake(STAKE_FALLBACK, 'ko')).toBe('1.1B')
    expect(formatStake(STAKE_FALLBACK, 'ja')).toBe('11億')
  })

  it('is never a literal in a page: every LiveStat formats the shared constant', () => {
    const root = join(process.cwd(), 'src/app/components/rebuild')
    const pages = readdirSync(root, { recursive: true, encoding: 'utf8' }).filter(
      (f) => f.endsWith('.tsx') && !f.endsWith('.stories.tsx')
    )
    const offenders = pages.filter((f) =>
      /<LiveStat kind="(total|committee)"[^>]*>\s*[\d.]+(B|億)?\s*<\/LiveStat>/.test(
        readFileSync(join(root, f), 'utf8')
      )
    )
    expect(pages.length).toBeGreaterThan(10)
    expect(offenders).toEqual([])
  })
})
