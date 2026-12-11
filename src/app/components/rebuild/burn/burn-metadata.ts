import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import { socialMetadata } from '@/app/lib/social-metadata'
import { localeAlternates, placeholderRobots } from '@/i18n/availability'
import type { Locale } from '@/i18n/locales'
import { textTags } from '@/i18n/rebuild/rich'

const PATH = '/oip10-burn'

/**
 * Metadata for the three burn tracker pages, from the rebuild catalog.
 *
 * The title is absolute: the catalog's already ends "| Orbs", so the root
 * template (`%s | Orbs`) would say it twice. New share images are RB-24's.
 */
export async function burnTrackerMetadata(locale: Locale): Promise<Metadata> {
  const t = await getTranslations({ locale, namespace: 'rb.oip10-burn' })
  const title = t.markup('meta.title', textTags(locale, 'oip10-burn', 'meta.title'))
  const description = t.markup('meta.description', textTags(locale, 'oip10-burn', 'meta.description'))
  const alternates = localeAlternates(PATH, locale)
  const social = socialMetadata({ title, description, locale, path: alternates.canonical })
  return {
    title: { absolute: title },
    description,
    alternates,
    robots: placeholderRobots(PATH, locale),
    openGraph: { ...social.openGraph, title },
    twitter: { ...social.twitter, title },
  }
}
