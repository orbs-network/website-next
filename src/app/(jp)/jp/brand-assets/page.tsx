import type { Metadata } from 'next'
import { RebuildBrandAssets } from '@/app/components/rebuild/brand-assets/rebuild-brand-assets'
import { marketingMetadata } from '@/app/marketing/metadata'

const PATH = '/brand-assets'

/** Its own route, not the catch-all's: see `REBUILT_PAGE_PATHS`. */
export async function generateMetadata(): Promise<Metadata> {
  return marketingMetadata(PATH, 'ja')
}

export default function Page() {
  return <RebuildBrandAssets locale="ja" />
}
