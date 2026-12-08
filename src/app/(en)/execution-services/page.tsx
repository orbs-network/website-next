import type { Metadata } from 'next'
import { RebuildExecutionServices } from '@/app/components/rebuild/execution-services/rebuild-execution-services'
import { marketingMetadata } from '@/app/marketing/metadata'

const PATH = '/execution-services'

/** Same helper as the Japanese and Korean routes, so the three cannot drift. */
export async function generateMetadata(): Promise<Metadata> {
  return marketingMetadata(PATH, 'en')
}

export default function Page() {
  return <RebuildExecutionServices locale="en" />
}
