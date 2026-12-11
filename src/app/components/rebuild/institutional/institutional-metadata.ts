import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import { rebuildShareImage, rebuildTabTitle } from '@/app/lib/rebuild-share'
import { socialMetadata } from '@/app/lib/social-metadata'
import { localeAlternates, placeholderRobots } from '@/i18n/availability'
import type { Locale } from '@/i18n/locales'
import { textTags } from '@/i18n/rebuild/rich'

const PATH = '/institutional'

/**
 * Metadata for the three Institutional pages, from the rebuild catalog.
 *
 * The tab gets the reference's short title, in the "dPERPS / Orbs" form
 * (RB-24); the share cards keep the catalog's long `meta.title`, which already
 * carries the brand, with the page's share image for this locale.
 */
export async function institutionalMetadata(locale: Locale): Promise<Metadata> {
  const t = await getTranslations({ locale, namespace: 'rb.institutional' })
  const title = t.markup('meta.title', textTags(locale, 'institutional', 'meta.title'))
  const description = t.markup('meta.description', textTags(locale, 'institutional', 'meta.description'))
  const alternates = localeAlternates(PATH, locale)
  const social = socialMetadata({
    title,
    description,
    locale,
    path: alternates.canonical,
    image: rebuildShareImage(PATH, locale),
  })
  return {
    title: { absolute: rebuildTabTitle(PATH, locale) },
    description,
    alternates,
    robots: placeholderRobots(PATH, locale),
    openGraph: { ...social.openGraph, title },
    twitter: { ...social.twitter, title },
  }
}
