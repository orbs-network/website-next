import type { Metadata } from 'next'
import { RebuildDperps } from '@/app/components/rebuild/dperps/rebuild-dperps'
import { marketingMetadata } from '@/app/marketing/metadata'

const PATH = '/dperps'

/** Same helper as the Korean and Japanese routes, which resolve through the marketing registry. */
export async function generateMetadata(): Promise<Metadata> {
  return marketingMetadata(PATH, 'en')
}

export default function Page() {
  return <RebuildDperps locale="en" />
}
