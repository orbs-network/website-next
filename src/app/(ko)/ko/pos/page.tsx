import type { Metadata } from 'next'
import { RebuildPos } from '@/app/components/rebuild/pos/rebuild-pos'
import { marketingMetadata } from '@/app/marketing/metadata'

const PATH = '/pos'

/** Its own route, not the catch-all's: see `REBUILT_PAGE_PATHS`. */
export async function generateMetadata(): Promise<Metadata> {
  return marketingMetadata(PATH, 'ko')
}

export default function Page() {
  return <RebuildPos locale="ko" />
}
