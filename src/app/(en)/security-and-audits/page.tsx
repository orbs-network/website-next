import type { Metadata } from 'next'
import { RebuildSecurity } from '@/app/components/rebuild/security/rebuild-security'
import { marketingMetadata } from '@/app/marketing/metadata'

const PATH = '/security-and-audits'

/** Same helper as the Korean and Japanese routes. */
export async function generateMetadata(): Promise<Metadata> {
  return marketingMetadata(PATH, 'en')
}

export default function Page() {
  return <RebuildSecurity locale="en" />
}
