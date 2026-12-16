import { BlogPostFields } from '@/app/lib/api'
import Link from 'next/link'
import Image from 'next/image'
import { getAssetUrl, getAuthorInfo } from '@/app/lib/api'
import { COVER_FRAME, coverImage } from '@/app/components/blog/cover'
import { cn } from '@/lib/utils'

/**
 * A post in the blog grid, as a rebuilt card (design QA, 16 Dec 2026): the
 * `--rb-surface` ground with a 1px rule that turns accent on hover, square.
 *
 * Every card in a row lines up part for part. The cover sits in the fixed 2:1
 * frame, the title gets the room it needs, and the author and date are pinned
 * to the card's foot on one line, so a two-line title does not push one
 * card's byline below its neighbour's.
 */
export function BlogCard({ post }: { post: BlogPostFields }) {
  const cover = coverImage(getAssetUrl(post.heroImage))
  const author = getAuthorInfo(post.author)

  return (
    <Link
      href={`/${post.slug}`}
      className={cn(
        'group flex h-full flex-col overflow-hidden border border-rb-line-2 bg-rb-surface transition-colors',
        'hover:border-rb-accent',
        'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rb-accent'
      )}
    >
      <div className={cn('relative shrink-0 overflow-hidden', COVER_FRAME)}>
        <Image
          src={cover.src}
          alt={post.title}
          fill
          className="object-cover transition-transform group-hover:scale-105 motion-reduce:transition-none motion-reduce:group-hover:scale-100"
          sizes="(min-width: 1024px) 33vw, (min-width: 768px) 50vw, 100vw"
        />
      </div>

      <div className="flex flex-1 flex-col gap-6 p-6">
        <h2 className="text-[1.125rem] font-normal leading-[1.35] tracking-[-0.005em] text-rb-fg transition-colors group-hover:text-rb-accent">
          {post.title}
        </h2>

        <div className="mt-auto flex min-h-7 items-center gap-2 text-[13px] leading-snug text-rb-muted">
          {author?.profilePictureUrl ? (
            <Image
              src={author.profilePictureUrl}
              alt=""
              width={28}
              height={28}
              className="size-7 shrink-0 rounded-full object-cover object-top"
            />
          ) : null}
          {/*
            One run of text rather than three flex items, so a narrow card
            wraps the date under the name instead of clipping the name.
          */}
          <p className="min-w-0">
            {author ? (
              <>
                <span className="font-medium text-rb-fg-2">{author.name}</span>
                <span aria-hidden="true"> · </span>
              </>
            ) : null}
            <time dateTime={post.date} className="whitespace-nowrap">
              {new Date(post.date).toLocaleDateString('en-US', {
                year: 'numeric',
                month: 'long',
                day: 'numeric',
              })}
            </time>
          </p>
        </div>
      </div>
    </Link>
  )
}
