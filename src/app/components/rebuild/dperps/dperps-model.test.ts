import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { createTranslator, type AbstractIntlMessages } from 'next-intl'
import { describe, expect, it, vi } from 'vitest'
import en from '@/i18n/messages/rebuild/en.json'
import ja from '@/i18n/messages/rebuild/ja.json'
import ko from '@/i18n/messages/rebuild/ko.json'
import { localeAlternates, placeholderRobots, translatedLocalesFor } from '@/i18n/availability'
import keys from '@/i18n/rebuild/keys.json'
import { findLocaleMarketingPage } from '@/app/marketing/registry'
import { KO_POSITIONS_MARKET } from '../home/home-model'
import { dperpsMetadata } from './dperps-metadata'
import { CODE_SAMPLES, DPERPS_DOCS, DPERPS_ROUTES, PERPS_VENUES, dexsHeading, sampleText } from './dperps-model'
import { initialChart } from './perps-chart'
import { ASKS, BIDS, CANDLES, TRADES } from './perps-hero-data'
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

const dir = join(process.cwd(), 'src/app/components/rebuild/dperps')
const source = ['rebuild-dperps.tsx', 'perps-hero-screen.tsx'].map((f) => readFileSync(join(dir, f), 'utf8')).join('\n')
/** Every `rb.dperps` key the page names, directly or through its section tables. */
const usedKeys = new Set(
  [...source.matchAll(/\b(?:s|rich|lang|text|pageText|title|body)(?:\(|: )\s*[`']([a-zA-Z0-9.${}]+)[`']/g)]
    .flatMap(([, k]) =>
      k.includes('${k}') ? ['launch', 'kol', 'leverage', 'spot'].flatMap((f) => [`faq.${f}.q`, `faq.${f}.a`]) : [k]
    )
    .filter((k) => !k.includes('${'))
    .concat(['screen.chart.volume', 'screen.status.poweredBy', 'hero.subNote'])
    .concat(
      [...source.matchAll(/\['(steps\.\w+)', '(steps\.\w+)'\]/g)].flatMap(([, a, b]) => [a, b]),
      [...source.matchAll(/\b(?:title|body): '([\w.]+)'/g)].map(([, k]) => k)
    )
)
const COMMON = [
  'cta.setUpPerps',
  'script.swipe',
  'script.long',
  'script.short',
  'script.notAvailable',
  'script.orderFilled',
  'script.orderFilledDetail',
  'script.positionClosed',
  'script.positionClosedDetail',
  'nav.products',
  'nav.securityAndAudits',
  'nav.docs',
  'footer.privacyPolicy',
]

const lookup = (messages: unknown, path: string) =>
  path
    .split('.')
    .reduce<unknown>((o, k) => (o && typeof o === 'object' ? (o as Record<string, unknown>)[k] : undefined), messages)

describe('rebuilt dPERPS page', () => {
  it.each(Object.entries(CATALOGS))('names only catalog keys that exist in %s', (_, messages) => {
    expect(usedKeys.size).toBeGreaterThan(100)
    const missing = [...usedKeys].filter((k) => typeof lookup(messages.dperps, k) !== 'string')
    expect(missing).toEqual([])
    for (const k of COMMON) expect(typeof lookup(messages.common, k), k).toBe('string')
    // The engine fills these in; a translation that lost one would show the brace.
    for (const p of ['side', 'size', 'price'])
      expect(lookup(messages.common, 'script.orderFilledDetail')).toContain(`{${p}}`)
    for (const p of ['market', 'side', 'lev', 'pnl'])
      expect(lookup(messages.common, 'script.positionClosedDetail')).toContain(`{${p}}`)
  })

  it('renders every string of the reference page', () => {
    const unused = Object.values(keys.dperps).filter((k) => !usedKeys.has(k) && !k.startsWith('meta.'))
    expect(unused).toEqual([])
  })

  it('is reachable in all three languages through the registry, with its own metadata', () => {
    expect(translatedLocalesFor('/dperps')).toEqual(['en', 'ja', 'ko'])
    for (const locale of ['en', 'ja', 'ko'] as const) {
      const entry = findLocaleMarketingPage('/dperps', locale)
      expect(entry?.namespace).toBe('rb.dperps')
      expect(entry?.metadata).toBe(dperpsMetadata)
      expect(placeholderRobots('/dperps', locale)).toBeUndefined()
    }
    expect(localeAlternates('/dperps', 'en').languages).toEqual({
      en: 'https://www.orbs.com/dperps/',
      ja: 'https://www.orbs.com/jp/dperps/',
      ko: 'https://www.orbs.com/ko/dperps/',
      'x-default': 'https://www.orbs.com/dperps/',
    })
  })

  it.each(['en', 'ja', 'ko'] as const)(
    'takes its %s title and description from the catalog, without a second brand',
    async (locale) => {
      const meta = await dperpsMetadata(locale)
      const title = String(lookup(CATALOGS[locale].dperps, 'meta.title')).replace(/<\/?wbr>/g, '')
      expect(meta.title).toEqual({ absolute: rebuildTabTitle('/dperps', locale) })
      expect(meta.openGraph?.title).toBe(title)
      expect(meta.twitter?.title).toBe(title)
      expect(String(meta.description)).not.toMatch(/<wbr>/)
      expect(meta.alternates?.canonical).toBe(
        `https://www.orbs.com/${locale === 'en' ? '' : locale === 'ja' ? 'jp/' : 'ko/'}dperps/`
      )
    }
  )

  it('links only to pages that exist', () => {
    const app = join(process.cwd(), 'src/app/(en)')
    const missing = Object.values(DPERPS_ROUTES)
      .filter((r) => r !== '/')
      .filter((r) => !existsSync(join(app, r.replace(/^\/|\/$/g, ''))))
    expect(missing).toEqual([])
    expect(Object.values(DPERPS_DOCS).every((p) => p.startsWith('/'))).toBe(true)
  })

  it('serves every logo it names, and names only the reference venues', () => {
    expect(PERPS_VENUES.map((v) => v.name)).toEqual([
      'QuickSwap',
      'THENA',
      'SpookySwap',
      'TrebleSwap',
      'Gryps',
      'Atlantis',
      'Carbon',
    ])
    const missing = PERPS_VENUES.filter((v) => !existsSync(join(process.cwd(), 'public', v.src)))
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
      const strings = [...usedKeys].map((k) => String(lookup(messages.dperps, k)))
      expect(strings.filter((v) => v.includes('—'))).toEqual([])
    }
  })

  it('keeps the Perps API sample illustrative and labelled so', () => {
    expect(lookup(en.dperps, 'api.illustrative')).toBe('Illustrative until confirmed.')
    for (const lines of Object.values(CODE_SAMPLES))
      expect(sampleText(lines).split('\n')[0]).toBe('# Illustrative example')
    expect(sampleText(CODE_SAMPLES.rest)).toBe(
      '# Illustrative example\nGET  /markets\nPOST /orders   {\n  "market": "BTC-PERP",\n  "side": "long",\n' +
        '  "size": "2000",\n  "leverage": 10\n}\nGET  /positions'
    )
  })

  it("applies the reference's Japanese and Korean heading overrides", () => {
    expect(dexsHeading('en')).toBe('DEXs')
    expect(dexsHeading('ko')).toBe('DEXs')
    expect(dexsHeading('ja')).toBe('DEX')
    expect(source).toContain('KO_POSITIONS_MARKET')
    expect(KO_POSITIONS_MARKET).toBe('거래쌍')
  })

  it("starts the hero from the reference's numbers", () => {
    expect(CANDLES).toHaveLength(80)
    expect([ASKS.length, BIDS.length, TRADES.length]).toEqual([12, 12, 9])
    expect(CANDLES[CANDLES.length - 1]).toEqual([64229.3, 64235.3, 64227.0, 64231.2, 1.24])
  })

  it("draws the hero chart's first frame exactly as the reference does", () => {
    // Captured by running the reference's perpshero.js `draw()` on the same candles.
    const chart = initialChart(CANDLES)
    expect(chart.svg.startsWith('<path class="gl" d="M0 62.0H586"/><path class="gl" d="M0 98.0H586"/>')).toBe(true)
    expect(chart.svg).toContain(
      '<g class="d"><path d="M3.5 174.7V182.4"/><rect x="1.3" y="175.6" width="4.3" height="4.4"'
    )
    expect(
      chart.svg.endsWith(
        '<rect class="v" x="552.4" y="283.2" width="4.3" height="8.8"/></g><path class="lp u" d="M0 84.3H586"/>'
      )
    ).toBe(true)
    expect(chart.axis).toBe(
      '<span style="top:59.13%">63,750.0</span><span style="top:43.01%">64,000.0</span>' +
        '<span style="top:10.76%">64,500.0</span><span class="vv" style="top:78.00%">8 K</span>' +
        '<span class="vv" style="top:87.67%">4 K</span><b class="ppx-tag u" style="top:28.10%">64,231.2</b>'
    )
    expect(chart.legend).toBe(
      '<span>BTC/USDT</span><span>1h</span><span class="o">O<i class="u">64,229.3</i> H<i class="u">64,235.3</i> ' +
        'L<i class="u">64,227.0</i> C<i class="u">64,231.2</i> <i class="u">+1.9</i></span>'
    )
    expect([chart.dir, chart.volume]).toEqual(['u', '1.24 K'])
  })
})
