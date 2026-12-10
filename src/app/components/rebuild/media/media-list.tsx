import Link from 'next/link'
import type { MediaMentionFields } from '@/app/lib/api'
import type { Locale } from '@/i18n/locales'
import { textLang } from '@/i18n/script'
import { mentionDate, pageItems, publisherName } from './media-model'

/**
 * The Media page's list parts, kept apart from the page so they render
 * without its data loaders (the stories render them in a browser).
 */

const EXTERNAL = { target: '_blank', rel: 'noopener' } as const

/**
 * One mention: the publication, the headline as published and the date, the
 * whole row a link out to the article. The arrow after the date marks it as
 * leaving the site; it is decoration, so it stays out of the link's name.
 */
export function MentionRow({ mention, locale }: { mention: MediaMentionFields; locale: Locale }) {
  const publisher = publisherName(mention.url)
  return (
    <a href={mention.url} {...EXTERNAL}>
      <span className="id" lang={textLang(publisher, locale)}>
        {publisher}
      </span>
      <span className="tt" lang={textLang(mention.headline, locale)}>
        {mention.headline}
      </span>
      <span className="dt">
        <time dateTime={mention.date.slice(0, 10)}>{mentionDate(mention.date, locale)}</time>{' '}
        <span aria-hidden="true">↗</span>
      </span>
    </a>
  )
}

/**
 * The numbered pager on pages 2 and later: digits and ellipses only, so it
 * needs no copy the catalog lacks. `label` names the landmark (the page's own
 * name, "Media"); the current page is `aria-current`, its neighbours `rel`
 * prev and next.
 */
export function NewsPager({
  current,
  total,
  label,
  lang,
  href,
}: {
  current: number
  total: number
  label: string
  lang?: string
  href: (page: number) => string
}) {
  return (
    <nav className="news-pages" aria-label={label} lang={lang}>
      {pageItems(current, total).map((item, i) =>
        item === 'gap' ? (
          <span key={`gap-${i}`} aria-hidden="true">
            …
          </span>
        ) : (
          <Link
            key={item}
            href={href(item)}
            aria-current={item === current ? 'page' : undefined}
            rel={item === current - 1 ? 'prev' : item === current + 1 ? 'next' : undefined}
          >
            {item}
          </Link>
        )
      )}
    </nav>
  )
}
