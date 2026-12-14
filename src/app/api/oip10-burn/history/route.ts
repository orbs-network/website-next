import { NextResponse } from 'next/server'
import { unstable_cache } from 'next/cache'
import { isSameOrigin } from '@/lib/same-origin'
import { buildHistory, type History, isSettled, type Rpc, scanTail, scanWindow, UpstreamError } from './history'

/**
 * The OIP-10 burn history for the burn tracker (`burn-app.js`), so the browser
 * no longer rescans Ethereum from the deployment block on every visit (about
 * 22 RPC calls at launch, 7 more each week). The page reads this once, then
 * keeps itself current through `/api/oip10-burn/rpc/` from the head it names.
 *
 * Fetch it with the trailing slash (`/api/oip10-burn/history/`):
 * `trailingSlash: true` 308s the slashless form.
 *
 * Cost per request is bounded three times over, so no request pattern can
 * spend more than a few RPC calls every five minutes per server instance:
 *
 *  1. The CDN serves the response for `S_MAXAGE`, stale for `SWR` after that.
 *  2. Behind it, Next's data cache (`unstable_cache`: this project does not
 *     enable Cache Components, so `use cache` is not available; see Next's
 *     "Caching (Previous Model)" guide) holds the tail for `TAIL_REVALIDATE`
 *     seconds, each final window from the last week (`SETTLED`), with its
 *     block times, for `RECENT_REVALIDATE`, and each older one for good. A
 *     request that misses the CDN (another region, a query string) reads
 *     those, not Ethereum. An entry past its time is served stale while one
 *     read refreshes it, and a refresh that fails keeps the last good entry.
 *     Nothing is cached until its logs and block hashes agree.
 *  3. On one instance, concurrent misses share one read (`inflight`), each
 *     entry has one read at a time, and a failed read is not retried for
 *     `FAIL_COOLDOWN_MS` (`shared`). Instances do not coordinate: a cold
 *     cache hit on several at once is read once by each.
 *
 * The rpcman key stays on the server, as in the RPC route, and the same
 * same-origin lock refuses cross-site requests before anything is read
 * (`Vary: Sec-Fetch-Site` keeps the CDN from answering them from the page's
 * copy). Every failure answers `no-store`, so neither the CDN nor the browser
 * keeps one.
 *
 * SETUP: the RPC route's `RPCMAN_KEY` (and optional `RPCMAN_APP_ID`). Without
 * it the route returns 503 and the page shows its "Unavailable" state.
 */

const UPSTREAM = 'https://rpcman.orbs.network/rpc'
const TIMEOUT_MS = 10_000
const S_MAXAGE = 300
const SWR = 600
/** Seconds the head and open windows are reused before Ethereum is asked again. */
const TAIL_REVALIDATE = 300
/** Seconds a final window less than `SETTLED` deep is reused before it is read again. */
const RECENT_REVALIDATE = 86_400
/** How long this instance waits after a failed read before trying that entry again. */
const FAIL_COOLDOWN_MS = 30_000

export const dynamic = 'force-dynamic'

function error(status: number, message: string) {
  return NextResponse.json({ error: message }, { status, headers: { 'Cache-Control': 'no-store' } })
}

const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v)

/**
 * A JSON-RPC read through rpcman, with the key read when it runs: the cached
 * reads below take their arguments into their cache keys, so the key is never
 * one of them. Never puts the URL, which carries the key, into an error
 * message: those reach the logs.
 */
let rid = 0
const rpc: Rpc = async (method, params) => {
  const url =
    UPSTREAM +
    '?key=' +
    encodeURIComponent(process.env.RPCMAN_KEY ?? '') +
    '&chainId=1&appId=' +
    encodeURIComponent(process.env.RPCMAN_APP_ID || 'oip10-burn')
  let res: Response
  try {
    res = await fetch(url, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ jsonrpc: '2.0', id: ++rid, method, params }),
      cache: 'no-store',
      signal: AbortSignal.timeout(TIMEOUT_MS),
    })
  } catch (err) {
    const timedOut = err instanceof Error && err.name === 'TimeoutError'
    throw new UpstreamError(`${method}: ${timedOut ? 'timed out' : 'unreachable'}`)
  }
  if (!res.ok) throw new UpstreamError(`${method}: HTTP ${res.status}`)
  const json: unknown = await res.json().catch(() => null)
  if (!isObj(json)) throw new UpstreamError(`${method}: invalid response`)
  if (json.error !== undefined) {
    const code = isObj(json.error) && typeof json.error.code === 'number' ? ` ${json.error.code}` : ''
    throw new UpstreamError(`${method}: RPC error${code}`)
  }
  return json.result
}

/*
  Cached reads, never nested: a nested `unstable_cache` skips its own cache.
  The data cache outlives deployments, so bump a key's `-v1` when what it
  holds changes meaning (`DEPLOY`, `CHUNK`, the log filter or a shape).
*/
const cachedTail = unstable_cache(() => shared('tail', () => scanTail(rpc)), ['oip10-burn-tail-v2'], {
  revalidate: TAIL_REVALIDATE,
})
const cachedWindow = unstable_cache(
  (k: number) => shared(`window:${k}`, () => scanWindow(rpc, k)),
  ['oip10-burn-window-v2'],
  { revalidate: false }
)
const cachedRecentWindow = unstable_cache(
  (k: number) => shared(`recent-window:${k}`, () => scanWindow(rpc, k)),
  ['oip10-burn-recent-window-v1'],
  { revalidate: RECENT_REVALIDATE }
)
const readWindow = (k: number, head: number) => (isSettled(k, head) ? cachedWindow(k) : cachedRecentWindow(k))

/*
  One Ethereum read per cache entry at a time on this instance, and none for
  `FAIL_COOLDOWN_MS` after one fails. A stale tail is refreshed in the
  background while the request returns at once, so the request-level
  `inflight` below has already cleared when the next request finds the tail
  still stale; Next dedupes that refresh only per request. Failures are not
  cached and their responses are `no-store`, so without the cooldown an
  outage would cost a full read (with retries) per request.
*/
const reads = new Map<string, Promise<unknown>>()
const failedAt = new Map<string, number>()
function shared<T>(key: string, read: () => Promise<T>): Promise<T> {
  const pending = reads.get(key) as Promise<T> | undefined
  if (pending) return pending
  const failed = failedAt.get(key)
  if (failed !== undefined && Date.now() - failed < FAIL_COOLDOWN_MS)
    return Promise.reject(new UpstreamError(`${key}: waiting after a failed read`))
  const p = read()
    .then(
      (value) => {
        failedAt.delete(key)
        return value
      },
      (err: unknown) => {
        failedAt.set(key, Date.now())
        throw err
      }
    )
    .finally(() => reads.delete(key))
  reads.set(key, p)
  return p
}

let inflight: Promise<History> | null = null

function readHistory(): Promise<History> {
  inflight ??= buildHistory({ tail: cachedTail, window: readWindow }).finally(() => {
    inflight = null
  })
  return inflight
}

export async function GET(req: Request) {
  if (!isSameOrigin(req.headers)) return error(403, 'Forbidden')
  if (!process.env.RPCMAN_KEY) return error(503, 'RPC is not configured')

  try {
    const history = await readHistory()
    return NextResponse.json(history, {
      headers: {
        'Cache-Control': `public, s-maxage=${S_MAXAGE}, stale-while-revalidate=${SWR}`,
        // A cross-site request misses the cached copy and reaches the lock above.
        Vary: 'Sec-Fetch-Site',
      },
    })
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err)
    console.error('oip10-burn history: read failed:', message)
    return error(502, 'Burn history is unavailable')
  }
}
