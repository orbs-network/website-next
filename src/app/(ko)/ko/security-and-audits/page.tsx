import type { Metadata } from 'next'
import { RebuildSecurity } from '@/app/components/rebuild/security/rebuild-security'
import { marketingMetadata } from '@/app/marketing/metadata'

const PATH = '/security-and-audits'

/** Its own route, not the catch-all's: see `REBUILT_PAGE_PATHS`. */
export async function generateMetadata(): Promise<Metadata> {
  return marketingMetadata(PATH, 'ko')
}

export default function Page() {
  return <RebuildSecurity locale="ko" />
}
