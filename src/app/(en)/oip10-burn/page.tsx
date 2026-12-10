import type { Metadata } from 'next'
import { RebuildBurnTracker } from '@/app/components/rebuild/burn/rebuild-burn-tracker'
import { marketingMetadata } from '@/app/marketing/metadata'

const PATH = '/oip10-burn'

/** Same helper as the Japanese and Korean routes, so the three cannot drift. */
export async function generateMetadata(): Promise<Metadata> {
  return marketingMetadata(PATH, 'en')
}

export default function Page() {
  return <RebuildBurnTracker locale="en" />
}
