import { BLOCKS } from '@contentful/rich-text-types'
import { createTranslator, type AbstractIntlMessages } from 'next-intl'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import en from '@/i18n/messages/en.json'
import ja from '@/i18n/messages/ja.json'
import ko from '@/i18n/messages/ko.json'
import rbEn from '@/i18n/messages/rebuild/en.json'
import rbJa from '@/i18n/messages/rebuild/ja.json'
import rbKo from '@/i18n/messages/rebuild/ko.json'
import type { Locale } from '@/i18n/locales'
import { WHITE_PAPERS } from '@/content/pages/white-papers'
import { getPostBySlug, type BlogPostFields } from './api'
import { generateMetadata as home } from '@/app/(en)/page'
import { generateMetadata as japaneseHome } from '@/app/(jp)/jp/page'
import { generateMetadata as koreanHome } from '@/app/(ko)/ko/page'
import { metadata as blog } from '@/app/(en)/blog/page'
import { generateMetadata as news } from '@/app/(en)/news/page'
import { generateMetadata as japaneseNews } from '@/app/(jp)/jp/news/page'
import { generateMetadata as koreanNews } from '@/app/(ko)/ko/news/page'
import { generateMetadata as blogPage } from '@/app/(en)/blog/page/[n]/page'
import { generateMetadata as newsPage } from '@/app/(en)/news/page/[n]/page'
import { generateMetadata as japaneseNewsPage } from '@/app/(jp)/jp/news/page/[n]/page'
import { generateMetadata as koreanNewsPage } from '@/app/(ko)/ko/news/page/[n]/page'
import { generateMetadata as article } from '@/app/(en)/[slug]/page'
import { whitePaperMetadata } from '@/app/marketing/white-paper'

const draft = vi.hoisted(() => ({ enabled: false }))
vi.mock('next/headers', () => ({ draftMode: async () => ({ isEnabled: draft.enabled }) }))
vi.mock('@/app/lib/api', async (importOriginal) => ({
  ...(await importOriginal<typeof import('./api')>()),
  getPostBySlug: vi.fn(),
}))
vi.mock('next-intl/server', () => ({
  getTranslations: async ({ locale, namespace }: { locale: Locale; namespace: string }) =>
    createTranslator({
      locale,
      namespace,
      messages: {
        ...{ en, ja, ko }[locale],
        rb: { en: rbEn, ja: rbJa, ko: rbKo }[locale],
      } as unknown as AbstractIntlMessages,
      onError: (error) => {
        throw error
      },
    }),
}))

beforeEach(() => {
  draft.enabled = false
  vi.mocked(getPostBySlug).mockReset()
})

describe('metadata entry points outside the marketing registry', () => {
  it('covers all three homepages: a short tab title, the long title and their own image to share', async () => {
    const homes = { en: await home(), ja: await japaneseHome(), ko: await koreanHome() }
    expect(Object.values(homes).map((page) => page.title)).toEqual([
      { absolute: 'Home | Orbs' },
      { absolute: 'ホーム | Orbs' },
      { absolute: '홈 | Orbs' },
    ])
    for (const [locale, page] of Object.entries(homes)) {
      const title = (page.openGraph as { title: string }).title
      expect(title).toMatch(/Orbs/)
      expect(page.openGraph).toMatchObject({
        description: page.description,
        url: page.alternates?.canonical,
        images: [{ url: `https://www.orbs.com/social/${locale}/home.png`, width: 1200, height: 630, alt: title }],
      })
      expect(page.twitter).toMatchObject({ card: 'summary_large_image', title, description: page.description })
    }
  })

  it('covers every archive/index with page-specific sharing text', async () => {
    const page2 = { params: Promise.resolve({ n: '2' }) }
    const metadata = [
      blog,
      await blogPage(page2),
      await newsPage(page2),
      await japaneseNewsPage(page2),
      await koreanNewsPage(page2),
    ]
    // The Media archive's later pages share its image in their locale; the blog
    // has none of its own, so shares the home page's.
    const images = [
      '/social/en/home.png',
      '/social/en/home.png',
      '/social/en/news.png',
      '/social/ja/news.png',
      '/social/ko/news.png',
    ]
    for (const [i, page] of metadata.entries()) {
      expect(page.openGraph).toMatchObject({
        title: `${page.title} | Orbs`,
        description: page.description,
        url: page.alternates?.canonical,
        images: [{ url: `https://www.orbs.com${images[i]}`, width: 1200, height: 630 }],
      })
      expect(page.twitter).toMatchObject({ card: 'summary_large_image', description: page.description })
    }
    expect(metadata.slice(1).map((page) => page.alternates?.canonical)).toEqual([
      'https://www.orbs.com/blog/page/2/',
      'https://www.orbs.com/news/page/2/',
      'https://www.orbs.com/jp/news/page/2/',
      'https://www.orbs.com/ko/news/page/2/',
    ])
  })

  it('gives the first Media page a short tab title and shares the long catalog title, in every language', async () => {
    const pages = [await news(), await japaneseNews(), await koreanNews()]
    expect(pages.map((page) => page.title)).toEqual([
      { absolute: 'News | Orbs' },
      { absolute: 'ニュース | Orbs' },
      { absolute: '뉴스 | Orbs' },
    ])
    for (const page of pages) {
      const title = (page.openGraph as { title: string }).title
      expect(title).toMatch(/ \| Orbs$/)
      expect(page.openGraph).toMatchObject({ title, description: page.description, url: page.alternates?.canonical })
      expect(page.twitter).toMatchObject({ card: 'summary_large_image', title, description: page.description })
    }
  })

  it('covers English and Korean white-paper details without changing canonical or robots policy', async () => {
    for (const paper of WHITE_PAPERS)
      for (const locale of ['en', 'ko'] as const) {
        const metadata = await whitePaperMetadata(paper.slug, locale)
        expect(metadata.description).toBeTruthy()
        expect(metadata.openGraph).toMatchObject({
          title: `${metadata.title} | Orbs`,
          description: metadata.description,
          url: metadata.alternates?.canonical,
          images: [{ url: `https://www.orbs.com/social/${locale}/home.png` }],
        })
        expect(metadata.description).not.toMatch(/\[[^\]]+\]\(/)
      }
  })

  it('keeps article metadata on the published/preview source already selected by the route', async () => {
    const post: BlogPostFields = {
      title: 'Preview headline',
      shortDescription: 'Preview introduction',
      date: '2026-11-01T00:00:00Z',
      author: { sys: { type: 'Link', linkType: 'Entry', id: 'author' } },
      content: { nodeType: BLOCKS.DOCUMENT, data: {}, content: [] },
    }
    draft.enabled = true
    vi.mocked(getPostBySlug).mockResolvedValue(post)
    const metadata = await article({ params: Promise.resolve({ slug: 'draft-post' }) })
    expect(getPostBySlug).toHaveBeenCalledWith('draft-post', true)
    expect(metadata.openGraph).toMatchObject({
      title: 'Preview headline | Orbs',
      type: 'article',
      description: 'Preview introduction',
    })
  })
})
