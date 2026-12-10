import type { Metadata } from 'next'
import { mediaMetadata } from '@/app/components/rebuild/media/media-metadata'
import { RebuildMediaPage } from '@/app/components/rebuild/media/rebuild-media-page'

// Time-based fallback. On-demand invalidation via the Contentful webhook is
// the primary path; this bounds staleness if a webhook is missed.
export const revalidate = 86400

/** Same helper in every locale, so the routes cannot drift. */
export async function generateMetadata(): Promise<Metadata> {
  return mediaMetadata('ko')
}

export default function NewsPage() {
  return <RebuildMediaPage locale="ko" currentPage={1} />
}
