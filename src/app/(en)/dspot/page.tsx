import type { Metadata } from 'next'
import { RebuildDspot } from '@/app/components/rebuild/dspot/rebuild-dspot'
import { marketingMetadata } from '@/app/marketing/metadata'

const PATH = '/dspot'

/** Same helper as the Korean and Japanese routes, which resolve through the marketing registry. */
export async function generateMetadata(): Promise<Metadata> {
  return marketingMetadata(PATH, 'en')
}

export default function Page() {
  return <RebuildDspot locale="en" />
}
