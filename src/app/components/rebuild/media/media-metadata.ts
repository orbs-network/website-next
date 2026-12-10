import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import { marketingSocialImage, socialMetadata } from '@/app/lib/social-metadata'
import { newsPagePath } from '@/app/lib/routes'
import { localeAlternates, placeholderRobots } from '@/i18n/availability'
import type { Locale } from '@/i18n/locales'
import { textTags } from '@/i18n/rebuild/rich'

const NS = 'news'

/**
 * Metadata for the Media pages, from the rebuild catalog, in any locale.
 *
 * Page 1's title is the catalog's, which already ends "| Orbs", so it is
 * absolute (the root template would say it twice). Later pages need titles of
 * their own, or every page of the archive shares one: the heading plus the
 * page number, with the root template adding "| Orbs".
 *
 * Every page is self-canonical (pointing pages 2+ at `/news/` would drop all
 * but the newest twelve mentions from the index) and lists the same page in
 * the other languages: the mentions and their order do not change by locale.
 */
export async function mediaMetadata(locale: Locale, page = 1): Promise<Metadata> {
  const t = await getTranslations({ locale, namespace: `rb.${NS}` })
  const plain = (key: string) => t.markup(key, textTags(locale, NS, key))
  const description = plain('meta.description')
  const path = newsPagePath(page)
  const alternates = localeAlternates(path, locale)
  const title = page === 1 ? plain('meta.title') : `${plain('hero.title')} · ${page}`
  const social = socialMetadata({
    title,
    description,
    locale,
    path: alternates.canonical,
    image: page === 1 ? marketingSocialImage('/news', locale) : undefined,
  })
  if (page > 1) return { title, description, alternates, robots: placeholderRobots(path, locale), ...social }
  return {
    title: { absolute: title },
    description,
    alternates,
    robots: placeholderRobots(path, locale),
    openGraph: { ...social.openGraph, title },
    twitter: { ...social.twitter, title },
  }
}
