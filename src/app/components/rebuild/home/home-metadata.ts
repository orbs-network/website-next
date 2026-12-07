import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import { HOME_PATH } from '@/app/lib/routes'
import { socialMetadata } from '@/app/lib/social-metadata'
import { localeAlternates, placeholderRobots } from '@/i18n/availability'
import type { Locale } from '@/i18n/locales'
import { textTags } from '@/i18n/rebuild/rich'

/**
 * Metadata for the three homes, from the rebuild catalog.
 *
 * The title is absolute: the catalog's "Orbs: Own the Venue" already carries
 * the brand, so the root template (`%s | Orbs`) would say it twice. The share
 * cards get the same title for the same reason.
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
  })
  return {
    title: { absolute: title },
    description,
    alternates,
    // Derived from the availability map: `undefined` while the page is translated.
    robots: placeholderRobots(HOME_PATH, locale),
    openGraph: { ...social.openGraph, title },
    twitter: { ...social.twitter, title },
  }
}
