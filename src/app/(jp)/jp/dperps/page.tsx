import type { Metadata } from 'next'
import { RebuildDperps } from '@/app/components/rebuild/dperps/rebuild-dperps'
import { marketingMetadata } from '@/app/marketing/metadata'

const PATH = '/dperps'

/** Its own route, not the catch-all's: see `REBUILT_PAGE_PATHS`. */
export async function generateMetadata(): Promise<Metadata> {
  return marketingMetadata(PATH, 'ja')
}

export default function Page() {
  return <RebuildDperps locale="ja" />
}
