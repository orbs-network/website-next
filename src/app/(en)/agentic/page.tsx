import type { Metadata } from 'next'
import { RebuildAgentic } from '@/app/components/rebuild/agentic/rebuild-agentic'
import { marketingMetadata } from '@/app/marketing/metadata'

const PATH = '/agentic'

/** Same helper as the Korean and Japanese routes. */
export async function generateMetadata(): Promise<Metadata> {
  return marketingMetadata(PATH, 'en')
}

export default function Page() {
  return <RebuildAgentic locale="en" />
}
