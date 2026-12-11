import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import { HOME_PATH } from '@/app/lib/routes'
import { rebuildShareImage, rebuildTabTitle } from '@/app/lib/rebuild-share'
import { socialMetadata } from '@/app/lib/social-metadata'
import { localeAlternates, placeholderRobots } from '@/i18n/availability'
import type { Locale } from '@/i18n/locales'
import { textTags } from '@/i18n/rebuild/rich'

/**
 * Metadata for the three homes, from the rebuild catalog.
 *
 * The tab gets the reference's short title, in the "dPERPS / Orbs" form
 * (RB-24); the share cards keep the catalog's long `meta.title`, which already
 * carries the brand, with the page's share image for this locale.
 */
export async function homeMetadata(locale: Locale): Promise<Metadata> {
  const t = await getTranslations({ locale, namespace: 'rb.home' })
  const title = t.markup('meta.title', textTags(locale, 'home', 'meta.title'))
  const description = t.markup('meta.description', textTags(locale, 'home', 'meta.description'))
  const alternates = localeAlternates(HOME_PATH, locale)
  const social = socialMetadata({
    title,
    description,
    locale,
    path: alternates.canonical,
    image: rebuildShareImage(HOME_PATH, locale),
  })
  return {
    title: { absolute: rebuildTabTitle(HOME_PATH, locale) },
    description,
    alternates,
    // Derived from the availability map: `undefined` while the page is translated.
    robots: placeholderRobots(HOME_PATH, locale),
    openGraph: { ...social.openGraph, title },
    twitter: { ...social.twitter, title },
  }
}
