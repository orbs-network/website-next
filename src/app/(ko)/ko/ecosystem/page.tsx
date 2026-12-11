import type { Metadata } from 'next'
import { RebuildEcosystem } from '@/app/components/rebuild/ecosystem/rebuild-ecosystem'
import { marketingMetadata } from '@/app/marketing/metadata'

const PATH = '/ecosystem'

/** Its own route, not the catch-all's: see `REBUILT_PAGE_PATHS`. */
export async function generateMetadata(): Promise<Metadata> {
  return marketingMetadata(PATH, 'ko')
}

export default function Page() {
  return <RebuildEcosystem locale="ko" />
}
