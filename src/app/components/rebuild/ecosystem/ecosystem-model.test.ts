import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { createTranslator, type AbstractIntlMessages } from 'next-intl'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'
import en from '@/i18n/messages/rebuild/en.json'
import ja from '@/i18n/messages/rebuild/ja.json'
import ko from '@/i18n/messages/rebuild/ko.json'
import { localeAlternates, placeholderRobots, translatedLocalesFor } from '@/i18n/availability'
import keys from '@/i18n/rebuild/keys.json'
import { findLocaleMarketingPage } from '@/app/marketing/registry'
import { RebuildEcosystem } from './rebuild-ecosystem'
import { ecosystemMetadata } from './ecosystem-metadata'
import { CARDS, ECOSYSTEM_ROUTES, FILTERS, filterCount } from './ecosystem-model'
import { rebuildTabTitle } from '@/app/lib/rebuild-share'

const CATALOGS = { en, ja, ko } as const
type CatalogLocale = keyof typeof CATALOGS
const NS = 'ecosystem'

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

const dir = join(process.cwd(), 'src/app/components/rebuild/ecosystem')
const css = () => readFileSync(join(dir, 'ecosystem.css'), 'utf8')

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

const render = async (locale: CatalogLocale) => renderToStaticMarkup(await RebuildEcosystem({ locale }))

/** The cards in the rendered grid, in order: element, link, categories and name. */
const renderedCards = (html: string) =>
  [
    ...html.matchAll(
      /<(a|div)(?: href="([^"]*)")? data-cat="([^"]*)"[^>]*>.*?<span class="nm"[^>]*>([^<]*)<\/span>.*?<\/\1>/g
    ),
  ].map(([, tag, href, cats, name]) => ({ tag, href, cats, name: decode(name) }))

/** The reference's 39 cards, in its order, with the profiles it links (ecosystem.html). */
const REFERENCE = [
  ['Carbon', 'https://x.com/CarbonTerminal'],
  ['THENA', 'https://x.com/thenafi_'],
  ['QuickSwap', 'https://x.com/QuickswapDEX'],
  ['TrebleSwap', 'https://x.com/TrebleSwap'],
  ['SpookySwap', 'https://x.com/Spookyswap'],
  ['Gryps', 'https://x.com/gryps_finance'],
  ['Atlantis', 'https://x.com/atlantisdex_xyz'],
  ['SushiSwap', 'https://x.com/SushiSwap'],
  ['PancakeSwap', 'https://x.com/pancakeswap'],
  ['SwapX', 'https://x.com/SwapXfi'],
  ['Lynex', 'https://x.com/LynexFi'],
  ['Ramses', 'https://x.com/RamsesExchange'],
  ['Kodiak', 'https://x.com/KodiakFi'],
  // DEC-5: the card stays, the link the reference gives it does not.
  ['DragonSwap', undefined],
  ['SparkDEX', 'https://x.com/SparkDexAI'],
  ['Shadow', 'https://x.com/ShadowOnSonic'],
  ['Blackhole', 'https://x.com/BlackHoleDEX'],
  ['Ring', 'https://x.com/ProtocolRing'],
  ['Odos', 'https://x.com/odosprotocol'],
  ['Velora', 'https://x.com/VeloraDex'],
  ['OpenOcean', 'https://x.com/de1_ai'],
  ['KyberSwap', 'https://x.com/KyberNetwork'],
  ['Rango', 'https://x.com/RangoExchange'],
  ['DODO', 'https://x.com/DodoResearch'],
  ['Lumia', 'https://x.com/BuildOnLumia'],
  ['Magpie', 'https://x.com/flytrade_'],
  ['Ethereum', 'https://x.com/ethereum'],
  ['BNB Chain', 'https://x.com/BNBChain'],
  ['Polygon PoS', 'https://x.com/0xPolygon'],
  ['Base', 'https://x.com/base'],
  ['Arbitrum', 'https://x.com/arbitrum'],
  ['Linea', 'https://x.com/LineaBuild'],
  ['Sonic', 'https://x.com/SonicLabs'],
  ['Avalanche', 'https://x.com/avax'],
  ['Berachain', 'https://x.com/berachain'],
  ['Sei', 'https://x.com/SeiNetwork'],
  ['Flare', 'https://x.com/FlareNetworks'],
  ['Katana', 'https://x.com/katana'],
  ['Monad', 'https://x.com/monad'],
] as const

describe('rebuilt Ecosystem page', () => {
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
      expect(text).toContain(plain(String(lookup(CATALOGS[locale].common, 'nav.ecosystem'))))
    }
  )

  it.each(Object.keys(CATALOGS) as CatalogLocale[])('has no em dashes in its %s copy', async (locale) => {
    const html = await render(locale)
    expect(pageText(html)).not.toContain('—')
    expect(decode(html)).not.toMatch(/aria-label="[^"]*—/)
  })

  it('shows the reference cards, in its order, linking the same profiles except DragonSwap', async () => {
    const cards = renderedCards(await render('en'))
    expect(cards.map(({ name, href }) => [name, href])).toEqual(REFERENCE.map(([name, href]) => [name, href]))
    for (const card of cards) expect(card.tag, card.name).toBe(card.href ? 'a' : 'div')
    expect(await render('en')).not.toContain('saphyre_xyz')
  })

  it('draws Carbon, Gryps, OpenOcean and Sei as square marks, as the reference does', () => {
    const logo = (name: string) => CARDS.find((card) => card.name === name)?.logo
    expect(logo('Carbon')).toBe('/marketing/ecosystem/marks/carbon-mark-on-light.svg')
    expect(logo('Gryps')).toBe('/marketing/ecosystem/marks/gryps-mark-on-light.svg')
    expect(logo('OpenOcean')).toBe('/marketing/ecosystem/marks/openocean-mark.svg')
    expect(logo('Sei')).toBe('/marketing/ecosystem/marks/sei-mark.svg')
  })

  it('sizes every logo in its tile with a rule of its own, and ships every file', () => {
    const source = css()
    for (const { name, logo } of CARDS) {
      expect(existsSync(join(process.cwd(), 'public', logo)), name).toBe(true)
      const file = logo.split('/').pop()
      expect(source, name).toContain(`img[src$='/${file}']`)
    }
  })

  it('counts each filter as the reference does, with All pressed until a reader picks another', async () => {
    expect(FILTERS.map(({ id }) => [id, filterCount(id)])).toEqual([
      ['all', 39],
      ['dperps', 7],
      ['dspot', 15],
      ['dsltp', 4],
      ['solvers', 8],
      ['chains', 13],
    ])
    const html = await render('en')
    const buttons = [...html.matchAll(/<button type="button" aria-pressed="(true|false)"[^>]*>(.*?)<\/button>/g)]
    expect(buttons.map(([, pressed, inner]) => [pressed, pageText(inner)])).toEqual([
      ['true', 'All 39'],
      ['false', 'dPERPS 7'],
      ['false', 'dSPOT 15'],
      ['false', 'Stop loss and take profit 4'],
      ['false', 'Solvers 8'],
      ['false', 'Chains 13'],
    ])
    // Every card shows until script filters.
    expect(html).not.toMatch(/hidden=""/)
    expect(html).toContain('<div class="ip-filter" role="group" aria-label="Filter by category">')
  })

  it('labels each card with its products, Solver or Chain, in the reference colours', async () => {
    const html = await render('en')
    const chips = (name: string) => {
      const card = html.match(
        new RegExp(`<span class="nm"[^>]*>${name}</span><span class="cats">(.*?)</span></(a|div)>`)
      )
      return [...card![1].matchAll(/<span class="([^"]+)"[^>]*>([^<]*)<\/span>/g)].map(([, c, t]) => `${c}:${t}`)
    }
    expect(chips('THENA')).toEqual(['chip perps:dPERPS', 'chip spot:dSPOT', 'chip spot:dSLTP'])
    expect(chips('Kodiak')).toEqual(['chip spot:dSPOT', 'chip spot:dSLTP'])
    expect(chips('Odos')).toEqual(['chip:Solver'])
    expect(chips('Monad')).toEqual(['chip:Chain'])
    expect(pageText(await render('ko'))).toContain('솔버')
    expect(pageText(await render('ja'))).toContain('チェーン')
  })

  it('keeps names the same in every language, marked as English on Korean and Japanese pages', async () => {
    for (const locale of ['ko', 'ja'] as const) {
      const html = await render(locale)
      expect(renderedCards(html).map(({ name }) => name)).toEqual(REFERENCE.map(([name]) => name))
      expect(html).toContain('<span class="nm" lang="en">Polygon PoS</span>')
      expect(html).toContain('<span class="chip perps" lang="en">dPERPS</span>')
      expect(html).toMatch(/<button type="button" aria-pressed="false" lang="en">dSPOT /)
    }
  })

  it('is reachable in all three languages through the registry, with its own metadata', () => {
    expect(translatedLocalesFor('/ecosystem')).toEqual(['en', 'ja', 'ko'])
    for (const locale of ['en', 'ja', 'ko'] as const) {
      const entry = findLocaleMarketingPage('/ecosystem', locale)
      expect(entry?.namespace).toBe('rb.ecosystem')
      expect(entry?.metadata).toBe(ecosystemMetadata)
      expect(placeholderRobots('/ecosystem', locale)).toBeUndefined()
    }
    expect(localeAlternates('/ecosystem', 'en').languages).toEqual({
      en: 'https://www.orbs.com/ecosystem/',
      ja: 'https://www.orbs.com/jp/ecosystem/',
      ko: 'https://www.orbs.com/ko/ecosystem/',
      'x-default': 'https://www.orbs.com/ecosystem/',
    })
  })

  it.each(['en', 'ja', 'ko'] as const)(
    'takes its %s title and description from the catalog, without a second brand',
    async (locale) => {
      const meta = await ecosystemMetadata(locale)
      const title = String(lookup(CATALOGS[locale][NS], 'meta.title')).replace(/<\/?wbr>/g, '')
      expect(meta.title).toEqual({ absolute: rebuildTabTitle('/ecosystem', locale) })
      expect(title.match(/Orbs$/g)).toHaveLength(1)
      expect(meta.openGraph?.title).toBe(title)
      expect(meta.twitter?.title).toBe(title)
      expect(String(meta.description)).not.toMatch(/<wbr>/)
      expect(meta.alternates?.canonical).toBe(
        `https://www.orbs.com/${locale === 'en' ? '' : locale === 'ja' ? 'jp/' : 'ko/'}ecosystem/`
      )
    }
  )

  it('links only to pages that exist, in the reader locale', async () => {
    const app = join(process.cwd(), 'src/app/(en)')
    const missing = Object.values(ECOSYSTEM_ROUTES)
      .filter((r) => r !== '/')
      .filter((r) => !existsSync(join(app, r.replace(/^\/|\/$/g, ''))))
    expect(missing).toEqual([])
    expect(await render('en')).toContain('<a class="link-arrow" href="/contact/">Talk to the team</a>')
    const ko = await render('ko')
    for (const r of ['/ko/', '/ko/contact/']) expect(ko).toContain(`href="${r}"`)
    const jp = await render('ja')
    for (const r of ['/jp/', '/jp/contact/']) expect(jp).toContain(`href="${r}"`)
  })

  it('opens every profile in a new tab, and links nothing else off the site', async () => {
    const html = await render('en')
    const external = [...html.matchAll(/<a [^>]*href="https?:[^"]*"[^>]*>/g)].map(([a]) => a)
    for (const a of external) expect(a).toMatch(/target="_blank" rel="noopener"/)
    const hrefs = external.map((a) => decode(a.match(/href="([^"]+)"/)?.[1] ?? ''))
    expect(hrefs).toEqual(REFERENCE.flatMap(([, href]) => (href ? [href] : [])))
    expect(hrefs).toHaveLength(38)
  })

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
