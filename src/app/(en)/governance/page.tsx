import type { Metadata } from 'next'
import { RebuildGovernance } from '@/app/components/rebuild/governance/rebuild-governance'
import { marketingMetadata } from '@/app/marketing/metadata'

const PATH = '/governance'

/** Same helper as the Korean and Japanese routes. */
export async function generateMetadata(): Promise<Metadata> {
  return marketingMetadata(PATH, 'en')
}

export default function Page() {
  return <RebuildGovernance locale="en" />
}
