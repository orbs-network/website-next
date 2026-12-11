import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import { rebuildShareImage, rebuildTabTitle } from '@/app/lib/rebuild-share'
import { socialMetadata } from '@/app/lib/social-metadata'
import { localeAlternates, placeholderRobots } from '@/i18n/availability'
import type { Locale } from '@/i18n/locales'
import { textTags } from '@/i18n/rebuild/rich'

const PATH = '/execution-services'

/**
 * Metadata for the three Execution Services pages, from the rebuild catalog.
 *
 * The tab gets the reference's short title, in the "dPERPS / Orbs" form
 * (RB-24); the share cards keep the catalog's long `meta.title`, which already
 * carries the brand, with the page's share image for this locale.
 */
export async function esMetadata(locale: Locale): Promise<Metadata> {
  const t = await getTranslations({ locale, namespace: 'rb.execution-services' })
  const title = t.markup('meta.title', textTags(locale, 'execution-services', 'meta.title'))
  const description = t.markup('meta.description', textTags(locale, 'execution-services', 'meta.description'))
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
