import type { Metadata } from 'next'
import { RebuildOverview } from '@/app/components/rebuild/overview/rebuild-overview'
import { marketingMetadata } from '@/app/marketing/metadata'

const PATH = '/overview'

/** Same helper as the Korean and Japanese routes. */
export async function generateMetadata(): Promise<Metadata> {
  return marketingMetadata(PATH, 'en')
}

export default function Page() {
  return <RebuildOverview locale="en" />
}
