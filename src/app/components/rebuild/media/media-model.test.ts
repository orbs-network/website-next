import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { createTranslator, type AbstractIntlMessages } from 'next-intl'
import { renderToStaticMarkup } from 'react-dom/server'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { MEDIA_PER_PAGE, type MediaMentionFields } from '@/app/lib/api'
import snapshot from '@/app/lib/contentful-snapshot/media-mentions.json'
import { localeAlternates, localeHref, placeholderRobots, shouldShowSelector } from '@/i18n/availability'
import en from '@/i18n/messages/rebuild/en.json'
import ja from '@/i18n/messages/rebuild/ja.json'
import ko from '@/i18n/messages/rebuild/ko.json'
import keys from '@/i18n/rebuild/keys.json'
import { mediaMetadata } from './media-metadata'
import { hasPublisherName, mentionDate, pageItems, parseNewsPage, publisherName } from './media-model'
import { RebuildMediaPage } from './rebuild-media-page'
import { rebuildTabTitle } from '@/app/lib/rebuild-share'

const CATALOGS = { en, ja, ko } as const
type CatalogLocale = keyof typeof CATALOGS
const LOCALES = Object.keys(CATALOGS) as CatalogLocale[]
const NS = 'news'
const PREFIX: Record<CatalogLocale, string> = { en: '', ja: '/jp', ko: '/ko' }

/** The committed snapshot's mentions, newest first, as `getMediaMentions` returns them. */
const MENTIONS = (snapshot.items as { fields: MediaMentionFields }[]).map(({ fields }) => fields)

const media = vi.hoisted(() => ({ mentions: [] as MediaMentionFields[] }))

vi.mock('next-intl/server', () => ({
  getTranslations: async ({ locale, namespace }: { locale: CatalogLocale; namespace: string }) =>
    createTranslator({
      locale,
      messages: { rb: CATALOGS[locale] } as unknown as AbstractIntlMessages,
      namespace,
      onError: (error) => {
        throw error
      },
    }),
}))
vi.mock('next/navigation', () => ({
  notFound: () => {
    throw new Error('NEXT_NOT_FOUND')
  },
}))
vi.mock('@/app/lib/api', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/app/lib/api')>()),
  getMediaMentions: async ({ skip = 0, limit = 12 } = {}) => ({
    items: media.mentions.slice(skip, skip + limit),
    total: media.mentions.length,
  }),
}))

beforeEach(() => {
  media.mentions = MENTIONS
})

const dir = join(process.cwd(), 'src/app/components/rebuild/media')

const lookup = (messages: unknown, path: string) =>
  path
    .split('.')
    .reduce<unknown>((o, k) => (o && typeof o === 'object' ? (o as Record<string, unknown>)[k] : undefined), messages)

/** A catalog string as it reads on the page: tags dropped, ICU quotes unescaped. */
const plain = (value: unknown) =>
  String(value)
    .replace(/<\/?[a-z0-9]+>/g, '')
    .replace(/''/g, "'")

const decode = (s: string) =>
  s
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')

const pageText = (html: string) => decode(html.replace(/<[^>]+>/g, ''))

/**
 * A headline as the reference typed it: straight apostrophes, and hyphens as
 * spaces (it has "shake up" and "Quantum Safe" where Contentful, and so this
 * page, has "shake-up" and "Quantum-Safe").
 */
const straight = (s: string) => s.replace(/[’‘]/g, "'").replace(/-/g, ' ')

const render = async (locale: CatalogLocale, currentPage = 1) =>
  renderToStaticMarkup(await RebuildMediaPage({ locale, currentPage }))

const lastPage = Math.ceil(MENTIONS.length / MEDIA_PER_PAGE)

describe('publisherName', () => {
  it("names the reference's rows as the reference does", () => {
    expect(publisherName('https://markets.businessinsider.com/news/currencies/x')).toBe('Business Insider')
    expect(publisherName('https://www.tokenpost.com/news/business/60290')).toBe('TokenPost')
    expect(publisherName('https://www.thestreet.com/crypto/x')).toBe('TheStreet')
    expect(publisherName('https://www.investing.com/analysis/x')).toBe('Investing.com')
    expect(publisherName('https://news.bitcoin.com/featured/x')).toBe('Bitcoin.com News')
    expect(publisherName('https://www.financemagnates.com/x')).toBe('Finance Magnates')
    expect(publisherName('https://mpost.io/x')).toBe('Mpost')
    expect(publisherName('https://uk.entrepreneur.com/x')).toBe('Entrepreneur')
    expect(publisherName('https://www.tradingview.com/news/chainwire:x')).toBe('TradingView')
  })

  it('names a Google redirect link by the article it leads to', () => {
    expect(publisherName('https://www.google.com/url?q=https://dailyhodl.com/2021/11/11/x&sa=D')).toBe('The Daily Hodl')
    expect(publisherName('https://www.google.com/url?q=https://m.investing.com/news/x')).toBe('Investing.com')
  })

  it('falls back to the domain for a publication it has no name for, and to nothing for a broken URL', () => {
    expect(publisherName('https://www.example-news.org/x')).toBe('example-news.org')
    expect(hasPublisherName('https://www.example-news.org/x')).toBe(false)
    expect(publisherName('not a url')).toBe('')
  })

  it('names every publication in the committed snapshot (add new ones to PUBLISHERS)', () => {
    const unnamed = [...new Set(MENTIONS.filter(({ url }) => !hasPublisherName(url)).map(({ url }) => url))]
    expect(unnamed).toEqual([])
  })
})

describe('mentionDate', () => {
  it('writes a date as the reference does in each language, on the day Contentful stored', () => {
    const date = '2026-11-18T00:00:00.000Z'
    expect(mentionDate(date, 'en')).toBe('Nov 18, 2026')
    expect(mentionDate(date, 'ko')).toBe('2026년 11월 18일')
    expect(mentionDate(date, 'ja')).toBe('2026年11月18日')
  })
})

describe('the same data as the reference', () => {
  it("finds the reference's sample rows in Contentful, in its order, with its dates in every language", () => {
    const samples = keys[NS] as Record<string, string>
    const headlines = Object.values(samples).filter((k) => k.startsWith('sample.headlines.'))
    const positions = headlines.map((k) => {
      const headline = plain(lookup(en[NS], k))
      return MENTIONS.findIndex((m) => straight(m.headline) === straight(headline))
    })
    expect(positions.every((i) => i >= 0)).toBe(true)
    expect([...positions].sort((a, b) => a - b)).toEqual(positions)
    // Each sample date is a mention's date, written by `mentionDate`, plus the arrow.
    const dates = Object.values(samples).filter((k) => k.startsWith('sample.dates.'))
    const shown = positions.map((i) => MENTIONS[i].date)
    for (const locale of LOCALES)
      for (const k of dates) {
        const written = plain(lookup(CATALOGS[locale][NS], k))
        expect(
          shown.some((d) => `${mentionDate(d, locale)} ↗` === written),
          `${locale} ${k}`
        ).toBe(true)
      }
  })

  it('counts the page as the catalog does: "Showing the latest 12" is one page of mentions', () => {
    for (const locale of LOCALES) expect(plain(lookup(CATALOGS[locale][NS], 'list.latest'))).toContain('12')
    expect(MEDIA_PER_PAGE).toBe(12)
  })
})

describe('pageItems and parseNewsPage', () => {
  it('shows the ends and the neighbours of the current page, with gaps between', () => {
    expect(pageItems(7, 27)).toEqual([1, 'gap', 6, 7, 8, 'gap', 27])
    expect(pageItems(2, 29)).toEqual([1, 2, 3, 'gap', 29])
    expect(pageItems(29, 29)).toEqual([1, 'gap', 28, 29])
    expect(pageItems(3, 4)).toEqual([1, 2, 3, 4])
    expect(pageItems(2, 2)).toEqual([1, 2])
  })

  it('accepts page 2 and later only, as written', () => {
    expect(parseNewsPage('2')).toBe(2)
    expect(parseNewsPage('10000')).toBe(10000)
    for (const raw of ['1', '0', '02', '2.5', 'abc', '10001', '1234567', '-3', ''])
      expect(parseNewsPage(raw)).toBeNull()
  })
})

describe('rebuilt Media page', () => {
  it.each(LOCALES)('renders every page string of the reference in %s', async (locale) => {
    const html = await render(locale)
    const text = pageText(html)
    const attrs = decode([...html.matchAll(/aria-label="([^"]*)"/g)].map(([, v]) => v).join('\n'))
    const missing = Object.values(keys[NS] as Record<string, string>)
      .filter((k) => !k.startsWith('meta.') && !k.startsWith('sample.'))
      .filter((k) => {
        const p = plain(lookup(CATALOGS[locale][NS], k))
        return !text.includes(p) && !attrs.includes(p)
      })
    expect(missing).toEqual([])
    for (const k of ['nav.media', 'nav.brandAssets', 'nav.contact'])
      expect(text).toContain(plain(lookup(CATALOGS[locale].common, k)))
  })

  it.each(LOCALES)('lists the newest twelve as published, linking out, in %s', async (locale) => {
    const html = await render(locale)
    const rows = [...html.matchAll(/<a href="([^"]+)" target="_blank" rel="noopener"><span class="id"[^>]*>/g)]
    expect(rows.map(([, href]) => decode(href))).toEqual(MENTIONS.slice(0, 12).map(({ url }) => url))
    const text = pageText(html)
    for (const m of MENTIONS.slice(0, 12)) {
      expect(text).toContain(m.headline)
      expect(text).toContain(`${mentionDate(m.date, locale)} ↗`)
    }
    // Headlines and publication names are English in a Korean or Japanese page (#103).
    if (locale !== 'en') expect(html).toContain(`<span class="tt" lang="en">`)
    else expect(html).not.toContain('lang="en"')
    // The arrow is decoration; the row's name is publication, headline and date.
    expect(html).toContain('<span aria-hidden="true">↗</span>')
  })

  it.each(LOCALES)('has no em dashes in its %s copy', async (locale) => {
    for (const page of [1, 2]) {
      const html = await render(locale, page)
      // Headlines are as published; the rule is for the page's own copy.
      expect(pageText(html.replace(/<span class="tt"[^>]*>[^<]*<\/span>/g, ''))).not.toContain('—')
      expect(decode(html)).not.toMatch(/aria-label="[^"]*—/)
    }
  })

  it.each(LOCALES)('sends page 1 to page 2 in %s, as the reference does', async (locale) => {
    const html = await render(locale)
    expect(html).toContain(`<a class="btn btn-ghost btn-sm" rel="next" href="${PREFIX[locale]}/news/page/2/"`)
    expect(html).not.toContain('news-pages')
    // The breadcrumb's last step is this page, not a link.
    expect(html).not.toMatch(/<nav class="breadcrumb"[^]*?href="[^"]*\/news\/"/)
  })

  it.each(LOCALES)('numbers the pages past the first in %s, and stops at the last', async (locale) => {
    const html = await render(locale, 7)
    const pager = html.match(/<nav class="news-pages"[^]*?<\/nav>/)?.[0] ?? ''
    expect(pageText(pager).replace(/\s+/g, '')).toBe(`1…678…${lastPage}`)
    expect(pager).toContain(`aria-current="page" href="${PREFIX[locale]}/news/page/7/"`)
    expect(pager).toContain(`<a href="${PREFIX[locale]}/news/">1</a>`)
    expect(pager).toContain(`rel="prev" href="${PREFIX[locale]}/news/page/6/"`)
    expect(html).toContain(`rel="next" href="${PREFIX[locale]}/news/page/8/"`)
    expect(html).not.toContain(plain(lookup(CATALOGS[locale][NS], 'list.latest')))
    // Back to the newest from the breadcrumb.
    expect(html).toMatch(new RegExp(`<nav class="breadcrumb"[^]*?href="${PREFIX[locale]}/news/"`))

    const last = await render(locale, lastPage)
    expect(last).not.toContain('btn btn-ghost btn-sm')
    expect(last).toContain(`aria-current="page" href="${PREFIX[locale]}/news/page/${lastPage}/">${lastPage}</a>`)
  })

  it('is a 404 past the last page, and an empty list (no pager, no count) with no coverage at all', async () => {
    await expect(render('en', lastPage + 1)).rejects.toThrow('NEXT_NOT_FOUND')
    media.mentions = []
    const html = await render('en')
    expect(html).not.toContain('ip-rowlist')
    expect(html).not.toContain('cta-row')
    expect(html).toContain('ip-callout-row')
  })

  it('links site pages in the reader locale', async () => {
    const html = await render('ja')
    for (const r of ['/jp/', '/jp/brand-assets/', '/jp/contact/', '/jp/news/page/2/'])
      expect(html).toContain(`href="${r}"`)
    // The blog is English only: the Newsroom link goes there from every language.
    expect(html).toContain('href="/blog/"')
    expect(await render('ko')).toContain('href="/ko/brand-assets/"')
  })
})

describe('Media in every language', () => {
  it('has the language selector on every page, and keeps the reader on the same page number', () => {
    for (const path of ['/news/', '/news/page/7/']) expect(shouldShowSelector(path), path).toBe(true)
    expect(localeHref('/news/page/7/', 'ja')).toBe('/jp/news/page/7/')
    expect(localeHref('/news/page/7/', 'ko')).toBe('/ko/news/page/7/')
    expect(localeHref('/news/', 'ja')).toBe('/jp/news/')
    // The blog stays English only.
    expect(shouldShowSelector('/blog/page/2/')).toBe(false)
  })

  it.each(LOCALES)('is indexable and lists its translations, page by page, in %s', async (locale) => {
    expect(placeholderRobots('/news/page/3', locale)).toBeUndefined()
    expect(localeAlternates('/news/page/3', locale).languages).toEqual({
      en: 'https://www.orbs.com/news/page/3/',
      ja: 'https://www.orbs.com/jp/news/page/3/',
      ko: 'https://www.orbs.com/ko/news/page/3/',
      'x-default': 'https://www.orbs.com/news/page/3/',
    })
    const first = await mediaMetadata(locale)
    const title = plain(lookup(CATALOGS[locale][NS], 'meta.title'))
    expect(first.title).toEqual({ absolute: rebuildTabTitle('/news', locale) })
    expect(first.openGraph?.title).toBe(title)
    expect(first.alternates?.canonical).toBe(`https://www.orbs.com${PREFIX[locale]}/news/`)
    expect(first.robots).toBeUndefined()

    const third = await mediaMetadata(locale, 3)
    expect(third.title).toBe(`${plain(lookup(CATALOGS[locale][NS], 'hero.title'))} · 3`)
    expect(third.openGraph?.title).toBe(`${third.title} | Orbs`)
    expect(third.alternates?.canonical).toBe(`https://www.orbs.com${PREFIX[locale]}/news/page/3/`)
    expect(String(third.description)).not.toMatch(/<wbr>/)
  })

  it('links no preview hosts directly', () => {
    const files = readdirSync(dir).filter((f) => /\.(ts|tsx|css)$/.test(f) && !f.endsWith('.test.ts'))
    const offenders = files.filter((f) => /netlify\.app|vercel\.app/.test(readFileSync(join(dir, f), 'utf8')))
    expect(offenders).toEqual([])
  })

  it('defines every custom property its CSS reads', () => {
    const source = readFileSync(join(dir, 'media.css'), 'utf8')
    const globals = readFileSync(join(process.cwd(), 'src/app/globals.css'), 'utf8')
    const inline = new Set(['--rb-sans'])
    const read = new Set([...source.matchAll(/var\((--[\w-]+)/g)].map(([, v]) => v))
    const undefinedVars = [...read].filter(
      (v) => !inline.has(v) && !source.includes(`${v}:`) && !globals.includes(`${v}:`)
    )
    expect(undefinedVars).toEqual([])
  })
})
