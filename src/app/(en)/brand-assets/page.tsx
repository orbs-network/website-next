import type { Metadata } from 'next'
import { RebuildBrandAssets } from '@/app/components/rebuild/brand-assets/rebuild-brand-assets'
import { marketingMetadata } from '@/app/marketing/metadata'

const PATH = '/brand-assets'

/** Same helper as the Japanese and Korean routes, so the three cannot drift. */
export async function generateMetadata(): Promise<Metadata> {
  return marketingMetadata(PATH, 'en')
}

export default function Page() {
  return <RebuildBrandAssets locale="en" />
}
