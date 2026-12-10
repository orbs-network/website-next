import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import { marketingSocialImage, socialMetadata } from '@/app/lib/social-metadata'
import { localeAlternates, placeholderRobots } from '@/i18n/availability'
import type { Locale } from '@/i18n/locales'
import { textTags } from '@/i18n/rebuild/rich'

const PATH = '/security-and-audits'

/**
 * Metadata for the three Security and audits pages, from the rebuild catalog.
 *
 * The title is absolute: the catalog's already ends "| Orbs", so the root
 * template (`%s | Orbs`) would say it twice. The share cards get the same
 * title for the same reason. New share images are RB-24's.
 */
export async function securityMetadata(locale: Locale): Promise<Metadata> {
  const t = await getTranslations({ locale, namespace: 'rb.security-and-audits' })
  const title = t.markup('meta.title', textTags(locale, 'security-and-audits', 'meta.title'))
  const description = t.markup('meta.description', textTags(locale, 'security-and-audits', 'meta.description'))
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
