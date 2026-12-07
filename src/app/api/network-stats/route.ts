import { NextResponse } from 'next/server'
import { readNetworkStats } from '@/app/lib/network-stats/read-network-stats'

/**
 * The live staking figures for rebuilt pages (SPEC RB-22).
 *
 * A route rather than a read in the page for the reason `network-status/route.ts`
 * gives at length: a revalidating fetch inside a page makes that page, and
 * anything sharing its layout, revalidate too. The pages stay static with the
 * fallback figure in their markup, and the browser asks for about eighty bytes.
 */

/** Matches `REVALIDATE_SECONDS` in `read-network-stats.ts`; must be a literal for Next. */
export const revalidate = 300

export async function GET() {
  const stats = await readNetworkStats()

  if (stats === null) {
    // The page keeps its fallback figure. 503 says why to anyone looking.
    return new NextResponse(null, { status: 503 })
  }

  return NextResponse.json(stats, {
    headers: {
      // Served by the CDN, and the last good reading keeps being served while
      // a new one is fetched: a stake figure a few minutes old is still true.
      'Cache-Control': `public, s-maxage=${revalidate}, stale-while-revalidate=${revalidate * 4}`,
    },
  })
}
