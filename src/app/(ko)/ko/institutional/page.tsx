import type { Metadata } from 'next'
import { RebuildInstitutional } from '@/app/components/rebuild/institutional/rebuild-institutional'
import { marketingMetadata } from '@/app/marketing/metadata'

const PATH = '/institutional'

/** Its own route, not the catch-all's: see `REBUILT_PAGE_PATHS`. */
export async function generateMetadata(): Promise<Metadata> {
  return marketingMetadata(PATH, 'ko')
}

export default function Page() {
  return <RebuildInstitutional locale="ko" />
}
