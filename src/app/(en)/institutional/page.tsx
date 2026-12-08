import type { Metadata } from 'next'
import { RebuildInstitutional } from '@/app/components/rebuild/institutional/rebuild-institutional'
import { marketingMetadata } from '@/app/marketing/metadata'

const PATH = '/institutional'

/** Same helper as the Korean and Japanese routes. */
export async function generateMetadata(): Promise<Metadata> {
  return marketingMetadata(PATH, 'en')
}

export default function Page() {
  return <RebuildInstitutional locale="en" />
}
