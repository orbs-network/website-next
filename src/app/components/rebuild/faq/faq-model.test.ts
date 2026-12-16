import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { createTranslator, type AbstractIntlMessages } from 'next-intl'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'
import { DOCS_ORIGIN, PORTAL_URL } from '@/app/lib/site'
import { findLocalePageMeta } from '@/app/marketing/page-meta'
import { JAPANESE_SOCIAL_LINKS, KOREAN_SOCIAL_LINKS } from '@/content/shared/socials'
import { localeAlternates, placeholderRobots, translatedLocalesFor } from '@/i18n/availability'
import en from '@/i18n/messages/rebuild/en.json'
import ja from '@/i18n/messages/rebuild/ja.json'
import ko from '@/i18n/messages/rebuild/ko.json'
import keys from '@/i18n/rebuild/keys.json'
import { faqMetadata } from './faq-metadata'
import { CURRENT_LINE_PX, currentSection, FAQ_ROUTES, FAQ_SECTIONS, pillRowFade } from './faq-model'
import { RebuildFaqPage } from './rebuild-faq-page'
import { rebuildTabTitle } from '@/app/lib/rebuild-share'

const CATALOGS = { en, ja, ko } as const
type CatalogLocale = keyof typeof CATALOGS
const NS = 'faq'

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

const dir = join(process.cwd(), 'src/app/components/rebuild/faq')
const css = () => readFileSync(join(dir, 'faq.css'), 'utf8')

const lookup = (messages: unknown, path: string) =>
  path
    .split('.')
    .reduce<unknown>((o, k) => (o && typeof o === 'object' ? (o as Record<string, unknown>)[k] : undefined), messages)

/** A catalog string as it reads on the page: tags dropped, ICU quotes unescaped. */
const plain = (value: string) => value.replace(/<\/?[a-z0-9]+>/g, '').replace(/''/g, "'")

const decode = (s: string) =>
  s
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')

/** The rendered page's text, entities decoded, tags dropped. */
const pageText = (html: string) => decode(html.replace(/<[^>]+>/g, ''))

const render = async (locale: CatalogLocale) => renderToStaticMarkup(await RebuildFaqPage({ locale }))

describe('rebuilt FAQ page', () => {
  it.each(Object.keys(CATALOGS) as CatalogLocale[])(
    'renders every string of the reference page in %s',
    async (locale) => {
      const html = await render(locale)
      const text = pageText(html)
      // Accessible names live in attributes, not text.
      const attrs = decode([...html.matchAll(/aria-label="([^"]*)"/g)].map(([, v]) => v).join('\n'))
      const missing = Object.values(keys[NS])
        .filter((k) => !k.startsWith('meta.'))
        .filter((k) => {
          const value = lookup(CATALOGS[locale][NS], k)
          if (typeof value !== 'string') return true
          const p = plain(value)
          return !text.includes(p) && !attrs.includes(p)
        })
      expect(missing).toEqual([])
      expect(text).toContain(plain(String(lookup(CATALOGS[locale].common, 'nav.faq'))))
    }
  )

  it.each(Object.keys(CATALOGS) as CatalogLocale[])('has no em dashes in its %s copy', async (locale) => {
    const html = await render(locale)
    expect(pageText(html)).not.toContain('—')
    expect(decode(html)).not.toMatch(/aria-label="[^"]*—/)
  })

  it('asks fourteen questions in four sections, only the very first open', async () => {
    expect(FAQ_SECTIONS.flatMap(({ items }) => items)).toHaveLength(14)
    const html = await render('en')
    expect(html.match(/<details\b/g)).toHaveLength(14)
    expect(html.match(/<details open="">/g)).toHaveLength(1)
    expect(html).toMatch(/<details open=""><summary>What is Orbs\?<\/summary>/)
    // Each answer is the question's own: a question and the next answer are adjacent.
    for (const { items } of FAQ_SECTIONS) {
      for (const item of items) {
        const q = plain(String(lookup(en.faq, `items.${item}.q`)))
        const a = plain(String(lookup(en.faq, `items.${item}.a`)))
        const text = pageText(html)
        expect(text.indexOf(a) - text.indexOf(q) - q.length, item).toBe(0)
      }
    }
  })

  it('points the section nav at each section, in order, the first marked current', async () => {
    const html = await render('en')
    const groups = [...html.matchAll(/<div class="ip-faq-group ip-anchor" id="([^"]+)"/g)].map(([, id]) => id)
    expect(groups).toEqual(FAQ_SECTIONS.map(({ id }) => id))
    const links = [...html.matchAll(/<a href="#([^"]+)" aria-current="(true|false)"/g)].map(([, id, cur]) => [id, cur])
    expect(links).toEqual(FAQ_SECTIONS.map(({ id }, i) => [id, i === 0 ? 'true' : 'false']))
  })

  it('marks current the last section past the line, or the first while none is', () => {
    const at = (...tops: number[]) => currentSection(FAQ_SECTIONS.map(({ id }, i) => ({ id, top: tops[i] })))
    expect(at(400, 900, 1400, 1900)).toBe('orbs')
    expect(at(-50, CURRENT_LINE_PX - 1, 700, 1200)).toBe('trading')
    expect(at(-900, -400, CURRENT_LINE_PX, 900)).toBe('trading')
    expect(at(-1500, -1000, -500, 100)).toBe('start')
  })

  it('fades only the pill row edges that have more pills past them', () => {
    // 874px of pills in a 390px row, as at 390 wide.
    expect(pillRowFade(0, 874, 390)).toBe('end')
    expect(pillRowFade(200, 874, 390)).toBe('both')
    expect(pillRowFade(484, 874, 390)).toBe('start')
    // Fractional offsets at either end count as the end.
    expect(pillRowFade(0.5, 874, 390)).toBe('end')
    expect(pillRowFade(483.4, 874, 390)).toBe('start')
    // A row that fits (the vertical nav above 900px) fades nowhere.
    expect(pillRowFade(0, 300, 300)).toBe('none')
  })

  it('links the answers where the reference does: site pages in the reader locale, docs through `docsUrl`', async () => {
    const html = await render('ko')
    for (const r of ['/ko/overview/', '/ko/dperps/', '/ko/dspot/', '/ko/execution-services/', '/ko/agentic/']) {
      expect(html).toContain(`href="${r}"`)
    }
    for (const r of ['/ko/institutional/', '/ko/contact/', '/ko/ecosystem/', '/ko/pos/', '/ko/security-and-audits/']) {
      expect(html).toContain(`href="${r}"`)
    }
    expect(await render('ja')).toContain('href="/jp/security-and-audits/"')
    const english = await render('en')
    expect(english.match(new RegExp(`href="${DOCS_ORIGIN}/"`, 'g'))).toHaveLength(4)
    expect(english.match(new RegExp(`href="${PORTAL_URL}"`, 'g'))).toHaveLength(2)
  })

  it('links only to pages that exist', () => {
    const app = join(process.cwd(), 'src/app/(en)')
    const tags = JSON.parse(readFileSync(join(process.cwd(), 'src/i18n/rebuild/tags.json'), 'utf8'))
    const fromCopy = Object.values(tags.en.faq as Record<string, Record<string, { to: { route?: string } }>>)
      .flatMap((spec) => Object.values(spec))
      .flatMap(({ to }) => (to.route ? [to.route] : []))
    const routes = [...Object.values(FAQ_ROUTES), ...fromCopy].filter((r) => r !== '/')
    expect(routes.filter((r) => !existsSync(join(app, r.replace(/^\/|\/$/g, ''))))).toEqual([])
  })

  it('opens every link off the site in a new tab', async () => {
    const html = await render('en')
    const external = [...html.matchAll(/<a [^>]*href="https?:[^"]*"[^>]*>/g)].map(([a]) => a)
    expect(external.length).toBeGreaterThan(0)
    for (const a of external) expect(a).toMatch(/target="_blank" rel="noopener"/)
  })

  it('sends Telegram to the community chat in every language, not the read-only announcement channels', async () => {
    const telegram = (html: string) => html.match(/<a class="x-link btn btn-ghost" href="([^"]+)"/)?.[1]
    for (const locale of ['en', 'ko', 'ja'] as const)
      expect(telegram(await render(locale))).toBe('https://t.me/OrbsNetwork')
    expect(telegram(await render('ko'))).not.toBe(KOREAN_SOCIAL_LINKS.telegram)
    expect(telegram(await render('ja'))).not.toBe(JAPANESE_SOCIAL_LINKS.telegram)
    // A brand name in a Korean or Japanese page says it is English (#103).
    expect(await render('ja')).toMatch(/lang="en">Telegram<\/a>/)
  })

  it('is reachable in all three languages through the registry, with its own metadata', () => {
    expect(translatedLocalesFor('/faq')).toEqual(['en', 'ja', 'ko'])
    for (const locale of ['en', 'ja', 'ko'] as const) {
      const entry = findLocalePageMeta('/faq', locale)
      expect(entry?.namespace).toBe('rb.faq')
      expect(entry?.metadata).toBe(faqMetadata)
      expect(placeholderRobots('/faq', locale)).toBeUndefined()
    }
    expect(localeAlternates('/faq', 'en').languages).toEqual({
      en: 'https://www.orbs.com/faq/',
      ja: 'https://www.orbs.com/jp/faq/',
      ko: 'https://www.orbs.com/ko/faq/',
      'x-default': 'https://www.orbs.com/faq/',
    })
  })

  it.each(['en', 'ja', 'ko'] as const)(
    'takes its %s title and description from the catalog, without a second brand',
    async (locale) => {
      const meta = await faqMetadata(locale)
      const title = String(lookup(CATALOGS[locale][NS], 'meta.title')).replace(/<\/?wbr>/g, '')
      expect(meta.title).toEqual({ absolute: rebuildTabTitle('/faq', locale) })
      expect(title.match(/Orbs$/g)).toHaveLength(1)
      expect(meta.openGraph?.title).toBe(title)
      expect(meta.twitter?.title).toBe(title)
      expect(String(meta.description)).not.toMatch(/<wbr>/)
      expect(meta.alternates?.canonical).toBe(
        `https://www.orbs.com/${locale === 'en' ? '' : locale === 'ja' ? 'jp/' : 'ko/'}faq/`
      )
    }
  )

  it('links no preview hosts directly', () => {
    const files = readdirSync(dir).filter((f) => /\.(ts|tsx|css)$/.test(f) && !f.endsWith('.test.ts'))
    const offenders = files.filter((f) => /netlify\.app|vercel\.app/.test(readFileSync(join(dir, f), 'utf8')))
    expect(offenders).toEqual([])
  })

  it('defines every custom property its CSS reads', () => {
    const source = css()
    const globals = readFileSync(join(process.cwd(), 'src/app/globals.css'), 'utf8')
    // Set by the root shell.
    const inline = new Set(['--rb-sans'])
    const read = new Set([...source.matchAll(/var\((--[\w-]+)/g)].map(([, v]) => v))
    const undefinedVars = [...read].filter(
      (v) => !inline.has(v) && !source.includes(`${v}:`) && !globals.includes(`${v}:`)
    )
    expect(undefinedVars).toEqual([])
  })
})
