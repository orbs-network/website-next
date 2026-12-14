import type { Metadata } from 'next'
import type { Locale } from '@/i18n/locales'
import heroImages from '@/content/social-images.json'
import { siteUrl } from './site'

export type SocialImage = { url: string; width?: number; height?: number; alt?: string }

/**
 * The share image of a page without one of its own (Contact, the blog, legal
 * pages, a post without artwork): the home page's, in the reader's locale.
 * It replaced the blog's placeholder cover after the review of 14 December
 * 2026. Like the rebuilt pages' images it has no alt of its own, so the alt is
 * the page title.
 */
export function defaultSocialImage(locale: Locale): SocialImage {
  return { url: `/social/${locale}/home.png`, width: 1200, height: 630 }
}

const OG_LOCALES: Record<Locale, string> = { en: 'en_US', ja: 'ja_JP', ko: 'ko_KR' }
const heroes: Record<string, { source: string }> = heroImages

/** The share image made from a not-yet-rebuilt page's hero artwork; rebuilt pages use `rebuildShareImage`. */
export function marketingSocialImage(path: string): SocialImage | undefined {
  if (!heroes[path]) return undefined
  return { url: `/social${path}.png`, width: 1200, height: 630 }
}

type SocialMetadataInput = {
  title: string
  description: string
  /** Canonical page URL/path; omitted for a layout or 404 rather than claiming the home URL. */
  path?: string
  locale?: Locale
  image?: SocialImage | null
  article?: { publishedTime?: string; modifiedTime?: string; authors?: string[] }
}

/** Complete objects per page: Next replaces nested OG/Twitter metadata rather than merging it. */
export function socialMetadata({
  title,
  description,
  path,
  locale = 'en',
  image,
  article,
}: SocialMetadataInput): Pick<Metadata, 'openGraph' | 'twitter'> {
  const artwork = image ?? defaultSocialImage(locale)
  const url = new URL(artwork.url, siteUrl).href
  const shareTitle = title === 'Orbs' ? title : `${title} | Orbs`
  const common = {
    title: shareTitle,
    description,
    siteName: 'Orbs',
    locale: OG_LOCALES[locale],
    ...(path ? { url: new URL(path, siteUrl).href } : {}),
    images: [{ ...artwork, url, alt: artwork.alt ?? title }],
  }

  return {
    openGraph: article ? { ...common, type: 'article', ...article } : { ...common, type: 'website' },
    twitter: {
      card: 'summary_large_image',
      site: '@orbs_network',
      title: shareTitle,
      description,
      images: [{ url, alt: artwork.alt ?? title }],
    },
  }
}

/** Enrich a page without changing its existing title, canonical/hreflang, or robots rules. */
export function withSocialMetadata<T extends Metadata & { title: string; description: string }>(
  metadata: T,
  options: Omit<SocialMetadataInput, 'title' | 'description' | 'path'> = {}
): T & Pick<Metadata, 'openGraph' | 'twitter'> {
  const canonical = metadata.alternates?.canonical
  const path = typeof canonical === 'string' ? canonical : canonical instanceof URL ? canonical.href : undefined
  return {
    ...metadata,
    ...socialMetadata({ title: metadata.title, description: metadata.description, path, ...options }),
  }
}
