/**
 * The burn tracker's history, as the page reads it from `/api/oip10-burn/history/`
 * and lays it out. Plain functions, shared by `burn-app.js` and its node tests.
 */

/** How far back the history table shows burns before folding the rest into "Older burns (N)". */
export const RECENT_MS = 28 * 864e5

const QUANTITY = /^0x[0-9a-fA-F]{1,16}$/
const HASH = /^0x[0-9a-fA-F]{64}$/

/** A burn as `eth_getLogs` returns it, which is how the app holds it. */
export type BurnLog = { transactionHash: string; blockNumber: string; logIndex: string; data: string }
export type BurnHistory = { head: number; logs: BurnLog[]; ts: Record<string, number> }

/**
 * The route's body, checked as strictly as the app checks the RPC's: a head
 * past `deploy`, well formed logs in chain order at or below it, and a time for
 * every burn block. Throws on anything else, so the app treats it as a failed read.
 */
export function parseHistory(body: unknown, deploy: number): BurnHistory {
  if (!body || typeof body !== 'object') throw new Error('bad history')
  const { head, logs, ts } = body as Record<string, unknown>
  if (typeof head !== 'number' || !Number.isSafeInteger(head) || head < deploy) throw new Error('bad history head')
  if (!Array.isArray(logs) || !ts || typeof ts !== 'object' || Array.isArray(ts)) throw new Error('bad history')
  const times = ts as Record<string, unknown>
  let last = -1
  const out: BurnLog[] = logs.map((l: unknown) => {
    if (!l || typeof l !== 'object') throw new Error('bad history log')
    const { transactionHash, blockNumber, logIndex, data } = l as Record<string, unknown>
    if (
      typeof transactionHash !== 'string' ||
      !HASH.test(transactionHash) ||
      typeof blockNumber !== 'string' ||
      !QUANTITY.test(blockNumber) ||
      typeof logIndex !== 'string' ||
      !QUANTITY.test(logIndex) ||
      typeof data !== 'string' ||
      !HASH.test(data)
    )
      throw new Error('bad history log')
    const block = parseInt(blockNumber, 16)
    const at = times[blockNumber]
    if (block < deploy || block > head || block < last) throw new Error('bad history order')
    if (typeof at !== 'number' || !Number.isFinite(at) || at <= 0) throw new Error('bad history time')
    last = block
    return { transactionHash, blockNumber, logIndex, data }
  })
  const kept: Record<string, number> = {}
  for (const l of out) kept[l.blockNumber] = times[l.blockNumber] as number
  return { head, logs: out, ts: kept }
}

/**
 * Splits burns, newest first, into those from the last four weeks and the
 * older rest, keeping the order. A burn without a time counts as recent, so
 * nothing is hidden for want of one.
 */
export function splitRecent<T>(newestFirst: T[], timeOf: (item: T) => number | undefined, now: number) {
  const cutoff = now - RECENT_MS
  const recent: T[] = []
  const older: T[] = []
  for (const item of newestFirst) {
    const at = timeOf(item)
    ;(typeof at === 'number' && at < cutoff ? older : recent).push(item)
  }
  return { recent, older }
}
