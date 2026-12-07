/**
 * The live staking figures on rebuilt pages (SPEC RB-22, Appendix B), read
 * from the committee contracts on the server.
 *
 * The reference reads them from the browser through public RPCs. Here the
 * route reads them and the CDN caches the answer, so the reader's browser
 * talks only to this site, and a crawl or a traffic spike costs two contract
 * calls every five minutes instead of four per page view.
 *
 * Each chain tries rpcman first when the server has its key, then two public
 * RPCs. rpcman serves Ethereum for the burn tracker; whether the same key
 * serves Polygon can only be seen where the key is (Vercel), and a public RPC
 * taking over is the right outcome either way.
 */

export type NetworkStats = {
  /** ORBS staked behind elected Guardians: committee weights on Ethereum plus Polygon. */
  stakeBackingElected: number
  /** Members of the Ethereum committee. */
  electedGuardians: number
  /** When the contracts were read, ISO 8601. */
  asOf: string
}

/** How long a reading is reused. Matches the route's `revalidate`. */
export const REVALIDATE_SECONDS = 300

/** Per RPC attempt. Three attempts per chain, chains in parallel. */
const TIMEOUT_MS = 4000

/** `getCommittee()`: returns (address[] addrs, uint256[] weights, bool[] certification). */
const GET_COMMITTEE = '0xab8f6ffe'

type Chain = { id: number; committee: string; publicRpcs: string[] }

const ETHEREUM: Chain = {
  id: 1,
  committee: '0x1a4c7891d2d04b2cd413b98bc3283c8d992f5fa7',
  publicRpcs: ['https://ethereum-rpc.publicnode.com', 'https://eth.drpc.org'],
}

const POLYGON: Chain = {
  id: 137,
  committee: '0x33Ce52A7B67CF55781bD3D99E4e234DB270dF5e4',
  publicRpcs: ['https://polygon-bor-rpc.publicnode.com', 'https://polygon.drpc.org'],
}

const RPCMAN = 'https://rpcman.orbs.network/rpc'

function rpcUrls(chain: Chain): string[] {
  const key = process.env.RPCMAN_KEY
  if (!key) return chain.publicRpcs
  const rpcman = `${RPCMAN}?key=${encodeURIComponent(key)}&chainId=${chain.id}&appId=orbs-website`
  return [rpcman, ...chain.publicRpcs]
}

/** Host only: the rpcman URL carries the key and must never reach a log. */
const hostOf = (url: string) => new URL(url).host

/**
 * Decodes `getCommittee()`'s return data into the member count and the sum of
 * weights in wei. Throws on anything that does not hold together: a reading
 * that is wrong is worse than none, because the page keeps its fallback figure
 * when there is none.
 */
export function decodeCommittee(hex: string): { size: number; weight: bigint } {
  if (!/^0x([0-9a-f]{64})+$/i.test(hex)) throw new Error('committee: not ABI words')
  const words = (hex.length - 2) / 64
  const word = (i: number) => {
    if (i < 0 || i >= words) throw new Error(`committee: word ${i} out of range`)
    return BigInt('0x' + hex.slice(2 + i * 64, 2 + (i + 1) * 64))
  }
  const offset = (i: number) => {
    const bytes = word(i)
    if (bytes % BigInt(32) !== BigInt(0)) throw new Error('committee: misaligned offset')
    return Number(bytes / BigInt(32))
  }

  const addrs = offset(0)
  const weights = offset(1)
  const size = Number(word(addrs))
  if (size === 0) throw new Error('committee: empty')
  if (Number(word(weights)) !== size) throw new Error('committee: addresses and weights differ in length')

  let weight = BigInt(0)
  for (let i = 0; i < size; i++) weight += word(weights + 1 + i)
  return { size, weight }
}

async function call(url: string, to: string, data: string): Promise<string> {
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'eth_call', params: [{ to, data }, 'latest'] }),
    next: { revalidate: REVALIDATE_SECONDS },
    signal: AbortSignal.timeout(TIMEOUT_MS),
  })
  if (!response.ok) throw new Error(`HTTP ${response.status}`)
  const body: { result?: unknown; error?: { message?: unknown } } = await response.json()
  if (typeof body.result !== 'string') throw new Error(`no result (${String(body.error?.message ?? 'empty')})`)
  return body.result
}

async function readCommittee(chain: Chain): Promise<{ size: number; weight: bigint }> {
  const failures: string[] = []
  for (const url of rpcUrls(chain)) {
    try {
      const committee = decodeCommittee(await call(url, chain.committee, GET_COMMITTEE))
      // Worth seeing in the logs: a provider that keeps failing costs 4s per read.
      if (failures.length)
        console.warn(`[network-stats] chain ${chain.id} read via ${hostOf(url)}; ${failures.join('; ')}`)
      return committee
    } catch (err) {
      failures.push(`${hostOf(url)}: ${err instanceof Error ? err.message : String(err)}`)
    }
  }
  throw new Error(`chain ${chain.id} committee unreadable; ${failures.join('; ')}`)
}

/** Wei to ORBS, to a thousandth: well inside a double at a billion ORBS. */
const toOrbs = (wei: bigint) => Number(wei / BigInt(10) ** BigInt(15)) / 1e3

/**
 * Reads the figures, or `null` when either chain cannot be read. Never a
 * partial sum: Ethereum alone would publish a stake figure 16% short.
 */
export async function readNetworkStats(): Promise<NetworkStats | null> {
  try {
    const [ethereum, polygon] = await Promise.all([readCommittee(ETHEREUM), readCommittee(POLYGON)])
    return {
      stakeBackingElected: toOrbs(ethereum.weight + polygon.weight),
      electedGuardians: ethereum.size,
      asOf: new Date().toISOString(),
    }
  } catch (err) {
    console.error('[network-stats] read failed:', err instanceof Error ? err.message : err)
    return null
  }
}
