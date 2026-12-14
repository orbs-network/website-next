import { withSocialMetadata } from '@/app/lib/social-metadata'
import { Metadata } from 'next'
import { BlogIndex, getTotalPages } from './blog-index'
import { blogPagePath } from '@/app/lib/routes'
import { absoluteUrl } from '@/app/lib/site'

// Time-based fallback. On-demand invalidation via the Contentful webhook
// (#19) is the primary path; this bounds staleness if a webhook is missed.
export const revalidate = 86400

export const metadata: Metadata = withSocialMetadata({
  title: 'Blog',
  description: 'Read the latest posts from the Orbs blog',
  alternates: {
    // Each page in the series is its own canonical. Pointing every page at
    // /blog would tell crawlers pages 2+ are duplicates and drop those posts
    // from the index entirely.
    canonical: absoluteUrl(blogPagePath(1)),
  },
})

export default async function BlogPage() {
  return <BlogIndex currentPage={1} />
}
