import { createTranslator, type AbstractIntlMessages } from 'next-intl'
import { describe, expect, it, vi } from 'vitest'
import en from '@/i18n/messages/en.json'
import ja from '@/i18n/messages/ja.json'
import ko from '@/i18n/messages/ko.json'
import rbEn from '@/i18n/messages/rebuild/en.json'
import rbJa from '@/i18n/messages/rebuild/ja.json'
import rbKo from '@/i18n/messages/rebuild/ko.json'
import { MARKETING_PAGE_PATHS } from '@/content/pages'
import { localeAlternates, localesFor, placeholderRobots } from '@/i18n/availability'
import type { Locale } from '@/i18n/locales'
import { marketingMetadata } from './metadata'
import { REBUILD_SHARE } from '@/app/lib/rebuild-share'

vi.mock('next-intl/server', () => ({
  getTranslations: async ({ locale, namespace }: { locale: Locale; namespace: string }) =>
    createTranslator({
      locale,
      namespace,
      // As `i18n/request.ts` assembles them: the rebuild catalogs under `rb`.
      messages: { ...{ en, ja, ko }[locale], rb: { en: rbEn, ja: rbJa, ko: rbKo }[locale] } as AbstractIntlMessages,
      onError: (error) => {
        throw error
      },
    }),
}))

const RB = { en: rbEn, ja: rbJa, ko: rbKo }
const RB_NAMESPACES: Record<string, string> = { '/': 'home', '/news': 'news' }

/** The rebuild catalog's long `meta.title`, with its inline tags dropped as the metadata does. */
async function rebuiltLongTitle(path: string, locale: Locale): Promise<string> {
  const ns = RB_NAMESPACES[path] ?? path.slice(1)
  const meta = (RB[locale] as unknown as Record<string, { meta: { title: string } }>)[ns].meta
  return meta.title.replace(/<[^>]+>/g, '')
}

const routes = MARKETING_PAGE_PATHS.flatMap((path) => localesFor(path).map((locale) => ({ path, locale })))

describe('marketing social metadata coverage', () => {
  it.each(routes)(
    '$locale $path retains its SEO policy and emits its own sharing metadata',
    async ({ path, locale }) => {
      const metadata = await marketingMetadata(path, locale)
      // A rebuilt page has an absolute short tab title ("dPERPS | Orbs") and
      // shares its catalog's long title, which already names the brand; the
      // others go through the root `%s | Orbs` template.
      const share = REBUILD_SHARE[path]
      const shareTitle = share ? await rebuiltLongTitle(path, locale) : `${metadata.title} | Orbs`
      if (share) {
        expect(metadata.title).toEqual({ absolute: share.tab[locale] })
        expect(metadata.openGraph?.images).toEqual([
          expect.objectContaining({ url: `https://www.orbs.com/social/${locale}/${share.image}.png`, alt: shareTitle }),
        ])
      }
      expect(metadata.title).toBeTruthy()
      expect(metadata.description).toBeTruthy()
      expect(metadata.alternates).toEqual(localeAlternates(path, locale))
      expect(metadata.robots).toEqual(placeholderRobots(path, locale))
      expect(metadata.openGraph).toMatchObject({
        title: shareTitle,
        description: metadata.description,
        url: metadata.alternates?.canonical,
        siteName: 'Orbs',
        type: 'website',
      })
      expect(metadata.twitter).toMatchObject({
        card: 'summary_large_image',
        title: shareTitle,
        description: metadata.description,
      })
    }
  )

  it('uses the home share image for a page without a hero and the Korean share image on the rebuilt dPERPS page', async () => {
    // The pages the review of 14 December 2026 found sharing the blog's placeholder cover.
    const pages = [
      '/contact',
      '/white-papers',
      '/privacy-policy',
      '/terms-of-use',
      '/cookies',
      '/accessibility-declaration',
    ]
    for (const path of pages)
      for (const locale of localesFor(path)) {
        const { openGraph } = await marketingMetadata(path, locale)
        expect(openGraph, `${locale} ${path}`).toMatchObject({
          images: [{ url: `https://www.orbs.com/social/${locale}/home.png`, width: 1200, height: 630 }],
        })
      }
    expect((await marketingMetadata('/dperps', 'ko')).openGraph).toMatchObject({
      images: [{ url: 'https://www.orbs.com/social/ko/dperps.png', width: 1200, height: 630 }],
    })
  })
})
