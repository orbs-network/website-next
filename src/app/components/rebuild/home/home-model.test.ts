import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { createTranslator, type AbstractIntlMessages } from 'next-intl'
import { describe, expect, it, vi } from 'vitest'
import en from '@/i18n/messages/rebuild/en.json'
import ja from '@/i18n/messages/rebuild/ja.json'
import ko from '@/i18n/messages/rebuild/ko.json'
import { localeAlternates, placeholderRobots, translatedLocalesFor } from '@/i18n/availability'
import { OVERVIEW_LINKS } from '@/content/pages/overview'
import keys from '@/i18n/rebuild/keys.json'
import { breakAfterSlashes } from './agents-band'
import { initialChart } from './hero-chart'
import { homeMetadata } from './home-metadata'
import { CHAINS, HOME_DOCS, HOME_ROUTES, KO_POSITIONS_MARKET, VENUES } from './home-model'
import { rebuildTabTitle } from '@/app/lib/rebuild-share'

const CATALOGS = { en, ja, ko } as const

vi.mock('next-intl/server', () => ({
  getTranslations: async ({ locale, namespace }: { locale: keyof typeof CATALOGS; namespace: string }) =>
    createTranslator({
      locale,
      messages: { rb: CATALOGS[locale] } as unknown as AbstractIntlMessages,
      namespace,
      onError: (error) => {
        throw error
      },
    }),
}))

const dir = join(process.cwd(), 'src/app/components/rebuild/home')
const source = ['rebuild-home.tsx', 'hero-screen.tsx'].map((f) => readFileSync(join(dir, f), 'utf8')).join('\n')
/** Every `rb.home` key the page names: `s('…')`, `rich('…')`, `copy('…')`, `lang('…')`, `text('…')`. */
const usedKeys = new Set(
  [...source.matchAll(/\b(?:s|rich|copy|lang|text)\(\s*[`']([a-zA-Z0-9.${}]+)[`']/g)].flatMap(([, k]) =>
    k.includes('${k}')
      ? (['venues', 'markets', 'chains'] as const).map((v) => k.replace('${k}', v))
      : k.includes('${')
        ? []
        : [k]
  )
)

const lookup = (messages: unknown, path: string) =>
  path
    .split('.')
    .reduce<unknown>((o, k) => (o && typeof o === 'object' ? (o as Record<string, unknown>)[k] : undefined), messages)

describe('rebuilt home', () => {
  it.each(Object.entries(CATALOGS))('names only catalog keys that exist in %s', (_, messages) => {
    expect(usedKeys.size).toBeGreaterThan(50)
    const missing = [...usedKeys].filter((k) => typeof lookup(messages.home, k) !== 'string')
    expect(missing).toEqual([])
    for (const k of ['cta.setUpPerps', 'script.orderToast', 'script.swipe']) {
      expect(typeof lookup(messages.common, k), k).toBe('string')
    }
    // The engine fills the size in; a translation that lost the placeholder would show none.
    expect(lookup(messages.common, 'script.orderToast')).toContain('{size}')
  })

  it('renders every string of the reference home except the coding-agents band and the newsletter (PR 2)', () => {
    const later = /^(agents|newsletter)\./
    const unused = Object.values(keys.home).filter((k) => !usedKeys.has(k) && !k.startsWith('meta.') && !later.test(k))
    expect(unused).toEqual([])
  })

  it('links only to pages that exist', () => {
    const app = join(process.cwd(), 'src/app/(en)')
    const missing = Object.values(HOME_ROUTES).filter((r) => !existsSync(join(app, r.replace(/^\/|\/$/g, ''))))
    expect(missing).toEqual([])
    expect(Object.values(HOME_DOCS).every((p) => p.startsWith('/'))).toBe(true)
  })

  it('serves every logo it names', () => {
    const missing = [...VENUES, ...CHAINS].filter((l) => !existsSync(join(process.cwd(), 'public', l.src)))
    expect(missing).toEqual([])
    expect(existsSync(join(process.cwd(), 'public/rebuild/brand/orbs-mark.svg'))).toBe(true)
  })

  it('links no preview hosts directly (docs go through `docsUrl`)', () => {
    const files = readdirSync(dir).filter((f) => /\.(ts|tsx|css)$/.test(f) && !f.endsWith('.test.ts'))
    const offenders = files.filter((f) => /netlify\.app|vercel\.app/.test(readFileSync(join(dir, f), 'utf8')))
    expect(offenders).toEqual([])
  })

  it('has no em dashes in its copy', () => {
    for (const messages of Object.values(CATALOGS)) {
      const strings = [...usedKeys].map((k) => String(lookup(messages.home, k)))
      expect(strings.filter((v) => v.includes('—'))).toEqual([])
    }
  })

  it('keeps the section that Overview links to as the products', () => {
    const fragment = OVERVIEW_LINKS.products.split('#')[1]
    expect(OVERVIEW_LINKS.products).toBe(`/#${fragment}`)
    expect(source).toContain(`id="${fragment}"`)
  })

  it("applies the reference's Korean positions-column override to the catalog's own string", () => {
    const overrides = JSON.parse(
      readFileSync(join(process.cwd(), 'src/i18n/rebuild/source/_locale-overrides.json'), 'utf8')
    ) as { ko: { text: { page: string; from: string; to: string }[] } }
    const entry = overrides.ko.text.find((t) => t.page.startsWith('index'))
    expect(entry?.to).toBe(KO_POSITIONS_MARKET)
    expect(lookup(ko.home, 'hero.screen.market')).toBe(entry?.from)
  })

  it("draws the hero chart's first frame exactly as the reference does", () => {
    const chart = initialChart()
    expect(chart.svg.startsWith('<path class="g" d="M0 135.92H400"/>')).toBe(true)
    expect(chart.svg).toContain('<path class="w d" d="M6.67 154.52V161.32"/>')
    expect(chart.svg.endsWith('<path class="lp" d="M0 24.22H400"/>')).toBe(true)
    expect(chart.axis).toBe('<span style="top:56.63%">62,000.0</span><span style="top:35.65%">63,000.0</span>')
    expect(chart.tagTop).toBe('10.09%')
  })

  it('is translated in all three languages, so none of the three is noindexed', () => {
    expect(translatedLocalesFor('/')).toEqual(['en', 'ja', 'ko'])
    for (const locale of ['en', 'ja', 'ko'] as const) {
      expect(placeholderRobots('/', locale)).toBeUndefined()
      expect(localeAlternates('/', locale).languages).toEqual({
        en: 'https://www.orbs.com/',
        ja: 'https://www.orbs.com/jp/',
        ko: 'https://www.orbs.com/ko/',
        'x-default': 'https://www.orbs.com/',
      })
    }
  })

  it.each(['en', 'ja', 'ko'] as const)(
    'takes its %s title and description from the catalog, without a second brand',
    async (locale) => {
      const meta = await homeMetadata(locale)
      const title = String(lookup(CATALOGS[locale].home, 'meta.title')).replace(/<\/?wbr>/g, '')
      expect(meta.title).toEqual({ absolute: rebuildTabTitle('/', locale) })
      expect(meta.openGraph?.title).toBe(title)
      expect(meta.twitter?.title).toBe(title)
      expect(String(meta.description)).not.toMatch(/<wbr>/)
      expect(meta.alternates?.canonical).toBe(
        `https://www.orbs.com/${locale === 'en' ? '' : locale === 'ja' ? 'jp/' : 'ko/'}`
      )
    }
  )
})

describe('Build with AI code', () => {
  /** The text runs of `breakAfterSlashes`, with `|` where it allows a break. */
  const runs = (text: string) =>
    breakAfterSlashes(text)
      .map((part) => (typeof part === 'string' ? part : '|'))
      .join('')

  it('lets an address wrap after a path slash, never inside the scheme', () => {
    expect(runs('Read https://docs.example.org/dperps/api.md first')).toBe(
      'Read https://docs.example.org/|dperps/|api.md first'
    )
  })

  it('leaves a leading slash, a trailing slash and plain text alone', () => {
    expect(runs('host.xyz/llms.txt, /dperps/api.md')).toBe('host.xyz/|llms.txt, /dperps/|api.md')
    expect(runs('https://docs.example.org/')).toBe('https://docs.example.org/')
    expect(runs('no address here')).toBe('no address here')
  })
})
