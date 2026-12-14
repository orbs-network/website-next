import { describe, expect, it } from 'vitest'
import { parseHistory, RECENT_MS, splitRecent } from './burn-history'

const DEPLOY = 26470738
const word = (n: number) => '0x' + n.toString(16).padStart(64, '0')
const log = (block: number) => ({
  transactionHash: word(block),
  blockNumber: '0x' + block.toString(16),
  logIndex: '0x0',
  data: word(1),
})

describe('splitRecent', () => {
  const now = Date.UTC(2026, 11, 14, 12)
  const at = (days: number) => ({ id: days, time: now - days * 864e5 })

  it('keeps the last four weeks and folds the rest, in order', () => {
    const items = [at(0), at(7), at(27), at(29), at(60)]
    const { recent, older } = splitRecent(items, (i) => i.time, now)
    expect(recent.map((i) => i.id)).toEqual([0, 7, 27])
    expect(older.map((i) => i.id)).toEqual([29, 60])
  })

  it('counts a burn exactly four weeks old as recent, and one a millisecond older as older', () => {
    const edge = { time: now - RECENT_MS }
    const past = { time: now - RECENT_MS - 1 }
    const { recent, older } = splitRecent([edge, past], (i) => i.time, now)
    expect(recent).toEqual([edge])
    expect(older).toEqual([past])
  })

  it('shows a burn without a time rather than hiding it', () => {
    const { recent, older } = splitRecent([{ time: undefined }], (i) => i.time, now)
    expect(recent).toHaveLength(1)
    expect(older).toHaveLength(0)
  })
})

describe('parseHistory', () => {
  const good = () => ({
    head: DEPLOY + 500,
    logs: [log(DEPLOY + 10), log(DEPLOY + 20)],
    ts: { [log(DEPLOY + 10).blockNumber]: 1e12, [log(DEPLOY + 20).blockNumber]: 1.1e12, '0x1': 5 },
  })

  it('accepts a well formed history and keeps only the times of its burns', () => {
    const h = parseHistory(good(), DEPLOY)
    expect(h.head).toBe(DEPLOY + 500)
    expect(h.logs).toHaveLength(2)
    expect(Object.keys(h.ts)).toEqual([log(DEPLOY + 10).blockNumber, log(DEPLOY + 20).blockNumber])
  })

  it('refuses anything else', () => {
    const bad: unknown[] = [
      null,
      { ...good(), head: DEPLOY - 1 },
      { ...good(), head: '0x1' },
      { ...good(), logs: {} },
      { ...good(), ts: [] },
      { ...good(), logs: [{ ...log(DEPLOY + 10), data: '0x1' }] },
      { ...good(), logs: [log(DEPLOY + 20), log(DEPLOY + 10)] },
      { ...good(), logs: [log(DEPLOY + 900)] },
      { ...good(), ts: {} },
      { ...good(), ts: { [log(DEPLOY + 10).blockNumber]: -1, [log(DEPLOY + 20).blockNumber]: 1 } },
    ]
    for (const body of bad) expect(() => parseHistory(body, DEPLOY)).toThrow()
  })
})
