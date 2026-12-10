import type { Metadata } from 'next'
import { RebuildFaqPage } from '@/app/components/rebuild/faq/rebuild-faq-page'
import { marketingMetadata } from '@/app/marketing/metadata'

const PATH = '/faq'

/** Same helper as the Japanese and Korean routes, so the three cannot drift. */
export async function generateMetadata(): Promise<Metadata> {
  return marketingMetadata(PATH, 'en')
}

export default function Page() {
  return <RebuildFaqPage locale="en" />
}
