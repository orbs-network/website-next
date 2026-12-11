import type { Metadata } from 'next'
import { RebuildOverview } from '@/app/components/rebuild/overview/rebuild-overview'
import { marketingMetadata } from '@/app/marketing/metadata'

const PATH = '/overview'

/** Its own route, not the catch-all's: see `REBUILT_PAGE_PATHS`. */
export async function generateMetadata(): Promise<Metadata> {
  return marketingMetadata(PATH, 'ko')
}

export default function Page() {
  return <RebuildOverview locale="ko" />
}
