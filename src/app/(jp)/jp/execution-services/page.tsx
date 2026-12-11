import type { Metadata } from 'next'
import { RebuildExecutionServices } from '@/app/components/rebuild/execution-services/rebuild-execution-services'
import { marketingMetadata } from '@/app/marketing/metadata'

const PATH = '/execution-services'

/** Its own route, not the catch-all's: see `REBUILT_PAGE_PATHS`. */
export async function generateMetadata(): Promise<Metadata> {
  return marketingMetadata(PATH, 'ja')
}

export default function Page() {
  return <RebuildExecutionServices locale="ja" />
}
