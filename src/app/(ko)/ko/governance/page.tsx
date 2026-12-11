import type { Metadata } from 'next'
import { RebuildGovernance } from '@/app/components/rebuild/governance/rebuild-governance'
import { marketingMetadata } from '@/app/marketing/metadata'

const PATH = '/governance'

/** Its own route, not the catch-all's: see `REBUILT_PAGE_PATHS`. */
export async function generateMetadata(): Promise<Metadata> {
  return marketingMetadata(PATH, 'ko')
}

export default function Page() {
  return <RebuildGovernance locale="ko" />
}
