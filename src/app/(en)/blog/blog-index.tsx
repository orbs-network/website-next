import { notFound } from 'next/navigation'
import { getPosts, POSTS_PER_PAGE } from '@/app/lib/api'
import { blogPagePath } from '@/app/lib/routes'
import { BlogCard } from './blog-card'
import { Pagination } from '@/app/components/pagination'
import { PageIntro, RB_WRAP } from '@/components/marketing/rb-page'
import { cn } from '@/lib/utils'

/**
 * The rebuilt inner-page hero, as on Media and FAQ (design QA, 16 Dec 2026):
 * title and lead on the column's left edge, 50px above the first row of cards
 * rather than the 128px of padding plus 40px of gap that stood there before.
 */
function Heading() {
  return (
    <PageIntro
      title="The Orbs Project Blog"
      lead="Thoughts about the Orbs project, open source, blockchain and engineering."
    />
  )
}

/** The column the cards and pager sit in: the intro's, 10px below it as Media's first section is. */
const BODY = cn(RB_WRAP, 'pb-rb-section pt-2.5')

/**
 * Shared body for `/blog` and `/blog/page/[n]` so the two routes cannot drift.
 */
export async function BlogIndex({ currentPage }: { currentPage: number }) {
  const { items, total } = await getPosts({
    skip: (currentPage - 1) * POSTS_PER_PAGE,
    limit: POSTS_PER_PAGE,
  })

  const totalPages = Math.max(1, Math.ceil(total / POSTS_PER_PAGE))

  // A page number past the end would otherwise render an empty grid at a
  // crawlable URL. Page 1 is exempt: an empty archive is a valid state.
  if (currentPage > 1 && items.length === 0) {
    notFound()
  }

  if (items.length === 0) {
    return (
      <div className="bg-rb-bg text-rb-fg">
        <Heading />
        <div className={BODY}>
          <p className="text-rb-fg-2">No posts found. Check back soon!</p>
        </div>
      </div>
    )
  }

  return (
    <div className="bg-rb-bg text-rb-fg">
      <Heading />
      <div className={BODY}>
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {items.map((post) => (
            <BlogCard key={post.slug} post={post} />
          ))}
        </div>
        <Pagination currentPage={currentPage} totalPages={totalPages} pathFor={blogPagePath} label="Blog pagination" />
      </div>
    </div>
  )
}

/** Page count, for `generateStaticParams` and canonical/prev-next metadata. */
export async function getTotalPages(): Promise<number> {
  // limit: 1 — we only want `total`, not the entries.
  const { total } = await getPosts({ skip: 0, limit: 1 })
  return Math.max(1, Math.ceil(total / POSTS_PER_PAGE))
}
