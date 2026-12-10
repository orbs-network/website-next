import Link from 'next/link'
import { notFound } from 'next/navigation'
import { getTranslations } from 'next-intl/server'
import type { ReactNode } from 'react'
import { getMediaMentions, MEDIA_PER_PAGE } from '@/app/lib/api'
import { newsPagePath } from '@/app/lib/routes'
import { localeHref } from '@/i18n/availability'
import type { Locale } from '@/i18n/locales'
import { richTags, textTags } from '@/i18n/rebuild/rich'
import { textLang } from '@/i18n/script'
import { Icon } from '../line-icons'
import type { StringProps } from '../string-props'
import { MentionRow, NewsPager } from './media-list'
import { MEDIA_ROUTES } from './media-model'
import './media.css'

const NS = 'news'

/** Page count, for `generateStaticParams`; `limit: 1` because only `total` is wanted. */
export async function getTotalNewsPages(): Promise<number> {
  const { total } = await getMediaMentions({ skip: 0, limit: 1 })
  return Math.max(1, Math.ceil(total / MEDIA_PER_PAGE))
}

/**
 * The rebuilt Media page (SPEC RB-17) for `/news/` and `/news/page/[n]/`, in
 * English, Korean and Japanese: the press mentions from Contentful, twelve to
 * a page, newest first, in the reference's row list. Page copy is from the
 * rebuild catalog (`rb.news`, plus `rb.common` for the breadcrumb's page name);
 * headlines stay as published, in every language.
 *
 * Page 1 is the reference's: "Showing the latest 12" and "Older coverage".
 * Later pages swap the count for a numbered pager (digits only, so no copy the
 * catalog lacks) and drop "Older coverage" on the last page.
 *
 * A server component with no client code. Layout is media.css, transcribed
 * from the reference; it relies on this element sitting directly in `<main>`
 * and on the sections being its direct children. The inline styles are the
 * reference's own, kept inline because its stylesheets match on some of them.
 */
export async function RebuildMediaPage({ locale, currentPage }: { locale: Locale; currentPage: number }) {
  const { items, total } = await getMediaMentions({
    skip: (currentPage - 1) * MEDIA_PER_PAGE,
    limit: MEDIA_PER_PAGE,
  })
  // A page past the end would otherwise be an empty list at a crawlable URL.
  // Page 1 is exempt: no coverage yet is a valid state.
  if (currentPage > 1 && items.length === 0) notFound()
  const totalPages = Math.max(1, Math.ceil(total / MEDIA_PER_PAGE))

  const t = await getTranslations({ locale, namespace: `rb.${NS}` })
  const common = await getTranslations({ locale, namespace: 'rb.common' })
  const text = (key: string) => t.markup(key, textTags(locale, NS, key))
  const rich = (key: string): ReactNode => t.rich(key, richTags(locale, NS, key))
  /** The language of one string, when it differs from the page's (#103). */
  const lang = (key: string) => textLang(text(key), locale)
  const s = (key: string): StringProps => ({ lang: lang(key), children: rich(key) })
  const commonS = (key: string): StringProps => {
    const value = common.markup(key, textTags(locale, 'common', key))
    return { lang: textLang(value, locale), children: value }
  }
  const media = common.markup('nav.media', textTags(locale, 'common', 'nav.media'))
  const route = (path: string) => localeHref(path, locale)
  const pageHref = (page: number) => route(newsPagePath(page))

  return (
    <div className="rb rb-news">
      <section className="hero dots ip-hero" style={{ paddingBottom: 40 }}>
        <div className="rb-wrap">
          <nav className="breadcrumb" aria-label={text('hero.breadcrumbLabel')} lang={lang('hero.breadcrumbLabel')}>
            <Link href={route(MEDIA_ROUTES.home)} {...s('hero.breadcrumbHome')} />
            <span aria-hidden="true">/</span>
            {currentPage === 1 ? (
              <span lang={textLang(media, locale)}>{media}</span>
            ) : (
              <Link href={pageHref(1)} lang={textLang(media, locale)}>
                {media}
              </Link>
            )}
          </nav>
          <span className="eyebrow accent" {...s('hero.eyebrow')} />
          <h1 style={{ maxWidth: '16ch' }} {...s('hero.title')} />
          <p className="lead" style={{ marginTop: 24 }} {...s('hero.lead')} />
        </div>
      </section>

      <section className="section" style={{ paddingTop: 10 }}>
        <div className="rb-wrap">
          {items.length > 0 && (
            <div className="ip-rowlist">
              {items.map((mention) => (
                <MentionRow key={mention.url} mention={mention} locale={locale} />
              ))}
            </div>
          )}
          {totalPages > 1 && (
            <div className="cta-row" style={{ justifyContent: 'space-between' }}>
              {currentPage === 1 ? (
                <span className="muted small" {...s('list.latest')} />
              ) : (
                <NewsPager
                  current={currentPage}
                  total={totalPages}
                  label={media}
                  lang={textLang(media, locale)}
                  href={pageHref}
                />
              )}
              {currentPage < totalPages && (
                <Link
                  className="btn btn-ghost btn-sm"
                  href={pageHref(currentPage + 1)}
                  rel="next"
                  lang={lang('list.older')}
                >
                  {rich('list.older')} <Icon name="arrow" />
                </Link>
              )}
            </div>
          )}
        </div>
      </section>

      <section className="section line-top">
        <div className="rb-wrap">
          <div className="ip-callout-row ip-press">
            <p {...s('press.body')} />
            <span className="ip-callout-links">
              <Link className="link-arrow" href={route(MEDIA_ROUTES.brandAssets)} {...commonS('nav.brandAssets')} />
              <Link className="link-arrow" href={route(MEDIA_ROUTES.contact)} {...commonS('nav.contact')} />
            </span>
          </div>
        </div>
      </section>
    </div>
  )
}
