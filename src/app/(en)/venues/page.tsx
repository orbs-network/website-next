import type { Metadata } from 'next'
import { RebuildVenues } from '@/app/components/rebuild/venues/rebuild-venues'
import { marketingMetadata } from '@/app/marketing/metadata'

const PATH = '/venues'

/** Same helper as the Korean route. No Japanese page: see `AVAILABILITY`. */
export async function generateMetadata(): Promise<Metadata> {
  return marketingMetadata(PATH, 'en')
}

export default function Page() {
  return <RebuildVenues locale="en" />
}
