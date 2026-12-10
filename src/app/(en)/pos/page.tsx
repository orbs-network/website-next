import type { Metadata } from 'next'
import { RebuildPos } from '@/app/components/rebuild/pos/rebuild-pos'
import { marketingMetadata } from '@/app/marketing/metadata'

const PATH = '/pos'

/** Same helper as the Korean and Japanese routes. */
export async function generateMetadata(): Promise<Metadata> {
  return marketingMetadata(PATH, 'en')
}

export default function Page() {
  return <RebuildPos locale="en" />
}
