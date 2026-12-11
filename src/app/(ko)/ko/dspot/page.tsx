import type { Metadata } from 'next'
import { RebuildDspot } from '@/app/components/rebuild/dspot/rebuild-dspot'
import { marketingMetadata } from '@/app/marketing/metadata'

const PATH = '/dspot'

/** Its own route, not the catch-all's: see `REBUILT_PAGE_PATHS`. */
export async function generateMetadata(): Promise<Metadata> {
  return marketingMetadata(PATH, 'ko')
}

export default function Page() {
  return <RebuildDspot locale="ko" />
}
