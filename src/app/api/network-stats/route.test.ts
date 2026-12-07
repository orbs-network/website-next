import { afterEach, describe, expect, it, vi } from 'vitest'

const read = vi.fn()
vi.mock('@/app/lib/network-stats/read-network-stats', () => ({ readNetworkStats: read }))

afterEach(() => {
  read.mockReset()
})

describe('GET /api/network-stats', () => {
  it('returns the reading with a CDN cache that serves stale while revalidating', async () => {
    const stats = { stakeBackingElected: 1_189_559_522.474, electedGuardians: 21, asOf: '2026-12-07T10:00:00.000Z' }
    read.mockResolvedValue(stats)
    const { GET, revalidate } = await import('./route')

    const response = await GET()
    expect(response.status).toBe(200)
    expect(await response.json()).toEqual(stats)
    expect(response.headers.get('cache-control')).toBe('public, s-maxage=300, stale-while-revalidate=1200')
    expect(revalidate).toBe(300)
  })

  it('answers 503 when the contracts cannot be read', async () => {
    read.mockResolvedValue(null)
    const { GET } = await import('./route')

    expect((await GET()).status).toBe(503)
  })
})
