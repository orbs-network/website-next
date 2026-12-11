import type { Metadata } from 'next'
import { RebuildBurnTracker } from '@/app/components/rebuild/burn/rebuild-burn-tracker'
import { marketingMetadata } from '@/app/marketing/metadata'

const PATH = '/oip10-burn'

/** Its own route, not the catch-all's: see `REBUILT_PAGE_PATHS`. */
export async function generateMetadata(): Promise<Metadata> {
  return marketingMetadata(PATH, 'ja')
}

export default function Page() {
  return <RebuildBurnTracker locale="ja" />
}
