import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import { marketingSocialImage, socialMetadata } from '@/app/lib/social-metadata'
import { localeAlternates, placeholderRobots } from '@/i18n/availability'
import type { Locale } from '@/i18n/locales'
import { textTags } from '@/i18n/rebuild/rich'

const PATH = '/dperps'

/**
 * Metadata for the three dPERPS pages, from the rebuild catalog.
 *
 * The title is absolute: the catalog's "… | Orbs dPERPS" already carries the
 * brand, so the root template (`%s | Orbs`) would say it twice. The share cards
 * get the same title for the same reason. The short tab title and new share
 * images are RB-24's.
 */
export async function dperpsMetadata(locale: Locale): Promise<Metadata> {
  const t = await getTranslations({ locale, namespace: 'rb.dperps' })
  const title = t.markup('meta.title', textTags(locale, 'dperps', 'meta.title'))
  const description = t.markup('meta.description', textTags(locale, 'dperps', 'meta.description'))
  const alternates = localeAlternates(PATH, locale)
  const social = socialMetadata({
    title,
    description,
    locale,
    path: alternates.canonical,
    image: marketingSocialImage(PATH, locale),
  })
  return {
    title: { absolute: title },
    description,
    alternates,
    robots: placeholderRobots(PATH, locale),
    openGraph: { ...social.openGraph, title },
    twitter: { ...social.twitter, title },
  }
}
