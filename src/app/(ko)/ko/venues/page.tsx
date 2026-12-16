import type { Metadata } from 'next'
import { RebuildVenues } from '@/app/components/rebuild/venues/rebuild-venues'
import { marketingMetadata } from '@/app/marketing/metadata'

const PATH = '/venues'

/** Its own route, not the catch-all's: see `REBUILT_PAGE_PATHS`. */
export async function generateMetadata(): Promise<Metadata> {
  return marketingMetadata(PATH, 'ko')
}

export default function Page() {
  return <RebuildVenues locale="ko" />
}
