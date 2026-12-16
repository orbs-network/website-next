import Link from 'next/link'
import type { Locale } from '@/i18n/locales'
import { cn } from '@/lib/utils'

type Props = {
  currentPage: number
  totalPages: number
  /**
   * Builds the href for a page number. Passed in rather than imported so the
   * same component serves /blog and /news — two copies of this logic would
   * drift, and the ellipsis rules are the fiddly part.
   */
  pathFor: (pageNumber: number) => string
  /** Distinguishes the two navs for screen readers. */
  label?: string
  locale?: Locale
}

/**
 * Builds a compact page list with ellipses, e.g. for page 7 of 27:
 *   1 … 6 7 8 … 27
 * Always includes the first and last page so the ends of the archive stay one
 * click away.
 */
function pageItems(currentPage: number, totalPages: number): (number | 'gap')[] {
  const pages = new Set<number>([1, totalPages, currentPage])
  if (currentPage - 1 > 1) pages.add(currentPage - 1)
  if (currentPage + 1 < totalPages) pages.add(currentPage + 1)

  const sorted = [...pages].filter((p) => p >= 1 && p <= totalPages).sort((a, b) => a - b)

  const items: (number | 'gap')[] = []
  let previous = 0
  for (const page of sorted) {
    if (previous && page - previous > 1) items.push('gap')
    items.push(page)
    previous = page
  }

  return items
}

export function Pagination({ currentPage, totalPages, pathFor, label = 'Pagination', locale = 'en' }: Props) {
  if (totalPages <= 1) return null

  const items = pageItems(currentPage, totalPages)
  /*
    Media's pager (`.news-pages` in media.css), so the two archives page alike
    (design QA, 16 Dec 2026): 36px boxes (40px on a phone) with a rule that
    shows on hover in the accent and on the current page in the text colour.
  */
  const linkClass = cn(
    'inline-flex h-10 min-w-10 items-center justify-center border border-transparent px-1.5 sm:h-9 sm:min-w-9',
    'text-rb-fg-2 transition-colors hover:border-rb-accent hover:text-rb-accent',
    'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rb-accent'
  )

  return (
    <nav className="mt-12 flex flex-wrap items-center gap-1 text-[13px] tabular-nums text-rb-fg-2" aria-label={label}>
      {currentPage > 1 && (
        <Link href={pathFor(currentPage - 1)} className={linkClass} rel="prev">
          {locale === 'ko' ? '이전' : 'Previous'}
        </Link>
      )}

      {items.map((item, index) =>
        item === 'gap' ? (
          <span
            key={`gap-${index}`}
            className="inline-flex h-10 min-w-5 items-center justify-center text-rb-muted sm:h-9"
            aria-hidden="true"
          >
            …
          </span>
        ) : (
          <Link
            key={item}
            href={pathFor(item)}
            className={cn(linkClass, item === currentPage && 'border-rb-fg text-rb-fg')}
            aria-label={locale === 'ko' ? `${item}페이지` : `Page ${item}`}
            aria-current={item === currentPage ? 'page' : undefined}
          >
            {item}
          </Link>
        )
      )}

      {currentPage < totalPages && (
        <Link href={pathFor(currentPage + 1)} className={linkClass} rel="next">
          {locale === 'ko' ? '다음' : 'Next'}
        </Link>
      )}
    </nav>
  )
}
