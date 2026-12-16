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
import { findLocalePageMeta } from '@/app/marketing/page-meta'
import { overviewMetadata } from './overview-metadata'
import {
  GUARD_DOTS,
  GUARD_LIT,
  GUARD_STEP,
  NETWORK_STATUS,
  OVERVIEW_CHAINS,
  OVERVIEW_DOCS_START,
  OVERVIEW_ROUTES,
  STAKE_BARS,
} from './overview-model'
import { RebuildOverview } from './rebuild-overview'
import { rebuildTabTitle } from '@/app/lib/rebuild-share'

const CATALOGS = { en, ja, ko } as const
type CatalogLocale = keyof typeof CATALOGS
const NS = 'overview'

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

const dir = join(process.cwd(), 'src/app/components/rebuild/overview')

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

const render = async (locale: CatalogLocale) => renderToStaticMarkup(await RebuildOverview({ locale }))

describe('rebuilt Network overview page', () => {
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
    }
  )

  it.each(Object.keys(CATALOGS) as CatalogLocale[])('keeps the shared words in %s', async (locale) => {
    const text = pageText(await render(locale))
    for (const key of ['nav.proofOfStake', 'nav.securityAndAudits', 'nav.governance', 'footer.startBuilding']) {
      expect(text).toContain(plain(String(lookup(CATALOGS[locale].common, key))))
    }
  })

  it.each(Object.keys(CATALOGS) as CatalogLocale[])('has no em dashes in its %s copy', async (locale) => {
    const html = await render(locale)
    expect(pageText(html)).not.toContain('—')
    expect(decode(html)).not.toMatch(/aria-label="[^"]*—/)
  })

  it('draws the map as one labelled group, its product links reachable, with the Guardians strip lit every fourth dot', async () => {
    const html = await render('en')
    expect(html).toContain(`<div class="rvc-map" role="group" aria-label="${en.overview.map.label}"`)
    expect(html.match(/<div class="wire" aria-hidden="true">(<i><\/i>){6}<\/div>/g)).toHaveLength(2)
    const dots = html.match(/<span class="gd">([^]*?)<\/span>/)?.[1] ?? ''
    expect(dots.match(/<i/g)).toHaveLength(GUARD_DOTS)
    expect(dots.match(/<i class="on">/g)).toHaveLength(
      Array.from({ length: GUARD_DOTS }, (_, i) => i).filter(GUARD_LIT).length
    )
    expect(html.match(/<span class="ch"><img class="ci mono" src="[^"]+" alt="" loading="lazy"\/>/g)).toHaveLength(
      OVERVIEW_CHAINS.length
    )
  })

  it('draws one stake bar per elected Guardian, at the reference heights', async () => {
    const html = await render('en')
    const heights = [...html.matchAll(/<i style="--h:(\d+)%"><\/i>/g)].map(([, h]) => Number(h))
    expect(heights).toEqual([...STAKE_BARS])
    expect(STAKE_BARS).toHaveLength(21)
    expect(GUARD_DOTS).toBe(21)
  })

  it('walks the Guardian strip through every dot', () => {
    const seen = new Set(Array.from({ length: GUARD_DOTS }, (_, n) => (n * GUARD_STEP) % GUARD_DOTS))
    expect(seen.size).toBe(GUARD_DOTS)
  })

  it('shows the staking fallbacks until the live figures load, in each language', async () => {
    expect(await render('en')).toContain('<span class="fig"><span data-staking="total">1.1B</span></span>')
    expect(await render('ja')).toContain('<span data-staking="total">11億</span>')
    expect(await render('en')).toContain('<span data-staking="committee">21</span>')
  })

  it('keeps the product and network names the same in every language', async () => {
    for (const locale of ['en', 'ko', 'ja'] as const) {
      const html = await render(locale)
      for (const name of ['Orbs L3', 'dPERPS', 'dSPOT', 'Execution Services', ...OVERVIEW_CHAINS.map((c) => c.name)]) {
        expect(html, `${name} in ${locale}`).toMatch(new RegExp(`>${name}<`))
      }
    }
    // Latin text in a Korean or Japanese page says it is English (#103).
    expect(await render('ko')).toContain('<b lang="en">Orbs L3</b>')
    expect(await render('ja')).toContain('<span class="nm" lang="en">Execution Services</span>')
    expect(await render('ja')).toContain('<span class="ch" lang="en"><img')
  })

  it('is reachable in all three languages through the registry, with its own metadata', () => {
    expect(translatedLocalesFor('/overview')).toEqual(['en', 'ja', 'ko'])
    for (const locale of ['en', 'ja', 'ko'] as const) {
      const entry = findLocalePageMeta('/overview', locale)
      expect(entry?.namespace).toBe('rb.overview')
      expect(entry?.metadata).toBe(overviewMetadata)
      expect(placeholderRobots('/overview', locale)).toBeUndefined()
    }
    expect(localeAlternates('/overview', 'en').languages).toEqual({
      en: 'https://www.orbs.com/overview/',
      ja: 'https://www.orbs.com/jp/overview/',
      ko: 'https://www.orbs.com/ko/overview/',
      'x-default': 'https://www.orbs.com/overview/',
    })
  })

  it.each(['en', 'ja', 'ko'] as const)(
    'takes its %s title and description from the catalog, without a second brand',
    async (locale) => {
      const meta = await overviewMetadata(locale)
      const title = String(lookup(CATALOGS[locale][NS], 'meta.title')).replace(/<\/?wbr>/g, '')
      expect(meta.title).toEqual({ absolute: rebuildTabTitle('/overview', locale) })
      expect(title.match(/Orbs$/g)).toHaveLength(1)
      expect(meta.openGraph?.title).toBe(title)
      expect(meta.twitter?.title).toBe(title)
      expect(String(meta.description)).not.toMatch(/<wbr>/)
      expect(meta.alternates?.canonical).toBe(
        `https://www.orbs.com/${locale === 'en' ? '' : locale === 'ja' ? 'jp/' : 'ko/'}overview/`
      )
    }
  )

  it('links only to pages that exist, and to the docs through `docsUrl`', async () => {
    const app = join(process.cwd(), 'src/app/(en)')
    const missing = Object.values(OVERVIEW_ROUTES)
      .filter((r) => r !== '/')
      .filter((r) => !existsSync(join(app, r.replace(/^\/|\/$/g, ''))))
    expect(missing).toEqual([])
    expect(OVERVIEW_DOCS_START).toBe('/')
    const html = await render('ko')
    for (const r of ['/ko/', '/ko/dperps/', '/ko/dspot/', '/ko/execution-services/', '/ko/pos/', '/ko/contact/']) {
      expect(html).toContain(`href="${r}"`)
    }
    // Each product is linked from the map and from the rail; staking from the hero and the security row.
    for (const r of ['/ko/dperps/', '/ko/dspot/', '/ko/execution-services/', '/ko/pos/']) {
      expect(html.match(new RegExp(`href="${r}"`, 'g')), r).toHaveLength(2)
    }
    expect(html).toContain('href="#products"')
    expect(html).toContain('id="products"')
    // Every link off the site opens in a new tab: network status and the docs.
    const external = [...html.matchAll(/<a [^>]*href="https?:[^"]*"[^>]*>/g)].map(([a]) => a)
    expect(external).toHaveLength(2)
    for (const a of external) expect(a).toMatch(/target="_blank" rel="noopener"/)
    expect(external.some((a) => a.includes(`href="${NETWORK_STATUS}"`))).toBe(true)
    // Security and audits has had a Japanese page since RB-14.
    expect(await render('ja')).toContain('href="/jp/security-and-audits/"')
    expect(await render('ja')).toContain('href="/jp/contact/"')
  })

  it('colours the track-record links by theme, not inline, so they stay legible in light mode', async () => {
    const html = await render('en')
    expect(html).not.toContain('--rb-peri-300')
    const css = readFileSync(join(dir, 'overview.css'), 'utf8')
    expect(css).toContain('html.dark .rb-overview .band-dark .link-arrow {\n  color: var(--rb-peri-300);')
  })

  it('links no preview hosts directly', () => {
    const files = readdirSync(dir).filter((f) => /\.(ts|tsx|css)$/.test(f) && !f.endsWith('.test.ts'))
    const offenders = files.filter((f) => /netlify\.app|vercel\.app/.test(readFileSync(join(dir, f), 'utf8')))
    expect(offenders).toEqual([])
  })

  it('serves every chain mark it names, and only the reference chains', () => {
    const pub = join(process.cwd(), 'public')
    expect(OVERVIEW_CHAINS.filter((c) => !existsSync(join(pub, c.src)))).toEqual([])
    expect(OVERVIEW_CHAINS.map((c) => c.name)).toEqual([
      'Robinhood Chain',
      'BNB Chain',
      'Arbitrum',
      'Polygon',
      'Monad',
      'Sonic',
      'Base',
      'Sei',
    ])
  })

  it('defines every custom property its CSS reads', () => {
    const css = readFileSync(join(dir, 'overview.css'), 'utf8')
    const globals = readFileSync(join(process.cwd(), 'src/app/globals.css'), 'utf8')
    // Set inline by the markup (`--h`) or by the root shell (`--rb-sans`).
    const inline = new Set(['--h', '--rb-sans'])
    const read = new Set([...css.matchAll(/var\((--[\w-]+)/g)].map(([, v]) => v))
    const undefinedVars = [...read].filter(
      (v) => !inline.has(v) && !css.includes(`${v}:`) && !globals.includes(`${v}:`)
    )
    expect(undefinedVars).toEqual([])
  })

  it('stills the falling dots, the trigger ping and the blinking under reduced motion', () => {
    const css = readFileSync(join(dir, 'overview.css'), 'utf8')
    const reduced = [...css.matchAll(/@media \(prefers-reduced-motion: reduce\) \{([^]*?)\n\}/g)]
      .map(([, body]) => body)
      .join('\n')
    for (const sel of [
      '.rb-overview .rvc-map .wire i::after',
      '.rb-overview .rvc-exec .ring',
      '.rb-overview .rvc-map .gd i',
    ]) {
      expect(reduced).toContain(sel)
    }
  })
})
