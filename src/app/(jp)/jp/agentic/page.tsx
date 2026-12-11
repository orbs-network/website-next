import type { Metadata } from 'next'
import { RebuildAgentic } from '@/app/components/rebuild/agentic/rebuild-agentic'
import { marketingMetadata } from '@/app/marketing/metadata'

const PATH = '/agentic'

/** Its own route, not the catch-all's: see `REBUILT_PAGE_PATHS`. */
export async function generateMetadata(): Promise<Metadata> {
  return marketingMetadata(PATH, 'ja')
}

export default function Page() {
  return <RebuildAgentic locale="ja" />
}
