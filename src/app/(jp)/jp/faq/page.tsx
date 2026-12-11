import type { Metadata } from 'next'
import { RebuildFaqPage } from '@/app/components/rebuild/faq/rebuild-faq-page'
import { marketingMetadata } from '@/app/marketing/metadata'

const PATH = '/faq'

/** Its own route, not the catch-all's: see `REBUILT_PAGE_PATHS`. */
export async function generateMetadata(): Promise<Metadata> {
  return marketingMetadata(PATH, 'ja')
}

export default function Page() {
  return <RebuildFaqPage locale="ja" />
}
