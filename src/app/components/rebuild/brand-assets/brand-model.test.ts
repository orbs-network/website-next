import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { createTranslator, type AbstractIntlMessages } from 'next-intl'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'
import { findLocalePageMeta } from '@/app/marketing/page-meta'
import { localeAlternates, placeholderRobots, translatedLocalesFor } from '@/i18n/availability'
import en from '@/i18n/messages/rebuild/en.json'
import ja from '@/i18n/messages/rebuild/ja.json'
import ko from '@/i18n/messages/rebuild/ko.json'
import keys from '@/i18n/rebuild/keys.json'
import { brandAssetsMetadata } from './brand-assets-metadata'
import {
  BRAND_DIR,
  brandHrefs,
  CORE_SWATCHES,
  LOGO_BACKGROUNDS,
  LOGO_LAYOUTS,
  LOGO_STYLES,
  logoFile,
  ORBIT_RINGS,
  PARTNER_DIR,
  PRIMARY_SWATCHES,
  PRODUCTS,
  SECONDARY_SWATCHES,
  SECTIONS,
  turnSeconds,
} from './brand-model'
import { RebuildBrandAssets } from './rebuild-brand-assets'
import { rebuildTabTitle } from '@/app/lib/rebuild-share'
import { INTEGRATION_COUNTS } from '@/content/shared/integrations'

const CATALOGS = { en, ja, ko } as const
type CatalogLocale = keyof typeof CATALOGS
const LOCALES = Object.keys(CATALOGS) as CatalogLocale[]
const NS = 'brand-assets'
const PREFIX: Record<CatalogLocale, string> = { en: '', ja: '/jp', ko: '/ko' }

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

const dir = join(process.cwd(), 'src/app/components/rebuild/brand-assets')
const publicDir = join(process.cwd(), 'public')

const lookup = (messages: unknown, path: string) =>
  path
    .split('.')
    .reduce<unknown>((o, k) => (o && typeof o === 'object' ? (o as Record<string, unknown>)[k] : undefined), messages)

/** A catalog string as it reads on the page: tags dropped, ICU quotes unescaped, counts filled in. */
const plain = (value: unknown) =>
  String(value)
    .replace(/<\/?[a-z0-9]+>/g, '')
    .replace(/''/g, "'")
    .replace(/\{(\w+)\}/g, (_, name: keyof typeof INTEGRATION_COUNTS) => String(INTEGRATION_COUNTS[name]))

const decode = (s: string) =>
  s
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')

const pageText = (html: string) => decode(html.replace(/<[^>]+>/g, ''))
const attrValues = (html: string, name: string) =>
  [...html.matchAll(new RegExp(`${name}="([^"]*)"`, 'g'))].map(([, v]) => decode(v))

const render = async (locale: CatalogLocale) => renderToStaticMarkup(await RebuildBrandAssets({ locale }))

describe('logo picker', () => {
  it("offers the reference's file for every choice", () => {
    const files = LOGO_LAYOUTS.flatMap((layout) =>
      LOGO_BACKGROUNDS.flatMap((bg) => LOGO_STYLES.map((style) => logoFile({ layout, bg, style })))
    )
    expect(files).toEqual([
      'orbs-logo-horizontal-color-light',
      'orbs-logo-horizontal-black',
      'orbs-logo-horizontal-color-dark',
      'orbs-logo-horizontal-white',
      'orbs-logo-stacked-color-light',
      'orbs-logo-stacked-black',
      'orbs-logo-stacked-color-dark',
      'orbs-logo-stacked-white',
      'orbs-mark-color',
      'orbs-mark-black',
      'orbs-mark-color',
      'orbs-mark-white',
    ])
  })
})

describe('downloads', () => {
  it('has a file on disk for every download and image the page can produce', () => {
    const missing = brandHrefs().filter((href) => !existsSync(join(publicDir, href)))
    expect(missing).toEqual([])
  })

  it.each(LOCALES)('links and shows only files that exist, in %s', async (locale) => {
    const html = await render(locale)
    const paths = [...attrValues(html, 'href'), ...attrValues(html, 'src')].filter(
      (p) => p.startsWith(`${BRAND_DIR}/`) || p.startsWith(`${PARTNER_DIR}/`)
    )
    expect(paths.length).toBeGreaterThan(30)
    expect(paths.filter((p) => !existsSync(join(publicDir, p)))).toEqual([])
    // Everything the server renders from the downloads is in the list the first test checks.
    const known = new Set(brandHrefs())
    expect(paths.filter((p) => p.startsWith(`${BRAND_DIR}/`) && !known.has(p))).toEqual([])
  })

  it('has every partner logo the orbit shows', () => {
    const partners = ORBIT_RINGS.flatMap((r) => r.partners)
    expect(partners).toHaveLength(9)
    expect(partners.filter((p) => !existsSync(join(publicDir, PARTNER_DIR, `${p}.svg`)))).toEqual([])
  })

  it.each(LOCALES)('names the product in each of its download links, in %s', async (locale) => {
    const html = await render(locale)
    for (const p of PRODUCTS)
      for (const d of p.downloads) {
        const link = html.match(new RegExp(`<a [^>]*href="${d.href}"[^>]*>([^]*?)</a>`))?.[1] ?? ''
        expect(pageText(link), d.href).toContain(
          `${p.name} ${plain(lookup(CATALOGS[locale][NS], `products.${d.key}`))}`
        )
      }
  })

  it('marks every download as one, so a click saves the file', async () => {
    const html = await render('en')
    const links = [...html.matchAll(/<a [^>]*href="(\/marketing\/brand-assets\/[^"]+)"[^>]*>/g)]
    expect(links.length).toBeGreaterThan(0)
    for (const [tag] of links) expect(tag).toMatch(/ download=""/)
  })
})

describe('colour', () => {
  it('names each swatch by its own hex in every language', () => {
    for (const locale of LOCALES)
      for (const { id, hex } of [...CORE_SWATCHES, ...PRIMARY_SWATCHES, ...SECONDARY_SWATCHES])
        expect(plain(lookup(CATALOGS[locale][NS], `colour.swatches.${id}.copy`)), `${locale} ${id}`).toContain(
          hex.slice(1)
        )
  })
})

describe('orbit', () => {
  it("turns each ring at the reference's speed", () => {
    // The reference adds `sp * 6` degrees a second: .9, -.62 and .42.
    expect(ORBIT_RINGS.map((r) => turnSeconds(r.speed))).toEqual(['66.667s', '96.774s', '142.857s'])
    expect(ORBIT_RINGS.map((r) => r.speed < 0)).toEqual([false, true, false])
  })
})

describe('rebuilt Brand assets page', () => {
  it.each(LOCALES)('renders every page string of the reference in %s', async (locale) => {
    const html = await render(locale)
    const text = pageText(html)
    const attrs = ['aria-label', 'title', 'alt', 'data-copy'].flatMap((a) => attrValues(html, a)).join('\n')
    const missing = Object.values(keys[NS] as Record<string, string>)
      .filter((k) => !k.startsWith('meta.'))
      .filter((k) => {
        const p = plain(lookup(CATALOGS[locale][NS], k))
        return !text.includes(p) && !attrs.includes(p)
      })
    expect(missing).toEqual([])
    for (const k of ['nav.products', 'nav.builders']) expect(text).toContain(plain(lookup(CATALOGS[locale].common, k)))
  })

  it.each(LOCALES)('has no em dashes in its %s copy', async (locale) => {
    const html = await render(locale)
    expect(pageText(html)).not.toContain('—')
    expect(['aria-label', 'title', 'alt', 'data-copy'].flatMap((a) => attrValues(html, a)).join('')).not.toContain('—')
  })

  it.each(LOCALES)('lists every section in the contents, in order, in %s', async (locale) => {
    const html = await render(locale)
    const toc = html.match(/<nav id="toc"[^]*?<\/nav>/)?.[0] ?? ''
    expect([...toc.matchAll(/href="#([a-z]+)"/g)].map(([, id]) => id)).toEqual([...SECTIONS])
    for (const id of SECTIONS) expect(html).toContain(`<section id="${id}">`)
    // None is current until the reader scrolls to it (the reference's state on load).
    expect(toc).not.toContain('aria-current')
  })

  it.each(LOCALES)('says which words are English in a %s page (#103)', async (locale) => {
    const html = await render(locale)
    if (locale === 'en') expect(html).not.toContain('lang="en"')
    else {
      expect(html).toContain('<h2 lang="en">Montserrat</h2>')
      expect(html).toContain('<h5 lang="en">dPERPS</h5>')
    }
  })

  it.each(LOCALES)('labels the %s colour scroller with the secondary heading, in the page language', async (locale) => {
    const html = await render(locale)
    const label = lookup(CATALOGS[locale][NS], 'colour.secondary')
    // Visible words are its name, so it carries no aria-label (and no English one on a KO or JA page).
    expect(html).toContain(`<button type="button" class="acc-next">${label}<svg`)
  })

  it('links the contact page in the reader locale', async () => {
    for (const locale of LOCALES) expect(await render(locale)).toContain(`href="${PREFIX[locale]}/contact/"`)
  })

  it('gives the client the toast with the hex left to fill in', async () => {
    // `BrandRoot` swaps `{hex}` for the colour; a catalog that dropped it would toast without one.
    for (const locale of LOCALES) expect(String(lookup(CATALOGS[locale].common, 'script.hexCopied'))).toContain('{hex}')
  })
})

describe('Brand assets in every language', () => {
  it('is reachable in all three languages through the registry, with its own metadata', () => {
    expect(translatedLocalesFor('/brand-assets')).toEqual(['en', 'ja', 'ko'])
    for (const locale of LOCALES) {
      const entry = findLocalePageMeta('/brand-assets', locale)
      expect(entry?.namespace).toBe('rb.brand-assets')
      expect(entry?.metadata).toBe(brandAssetsMetadata)
      expect(placeholderRobots('/brand-assets', locale)).toBeUndefined()
    }
    expect(localeAlternates('/brand-assets', 'en').languages).toEqual({
      en: 'https://www.orbs.com/brand-assets/',
      ja: 'https://www.orbs.com/jp/brand-assets/',
      ko: 'https://www.orbs.com/ko/brand-assets/',
      'x-default': 'https://www.orbs.com/brand-assets/',
    })
  })

  it.each(LOCALES)('takes its %s title and description from the catalog, without a second brand', async (locale) => {
    const meta = await brandAssetsMetadata(locale)
    const title = plain(lookup(CATALOGS[locale][NS], 'meta.title'))
    expect(meta.title).toEqual({ absolute: rebuildTabTitle('/brand-assets', locale) })
    expect(title.match(/Orbs$/g)).toHaveLength(1)
    expect(meta.openGraph?.title).toBe(title)
    expect(meta.twitter?.title).toBe(title)
    expect(String(meta.description)).not.toMatch(/<wbr>/)
    expect(meta.alternates?.canonical).toBe(`https://www.orbs.com${PREFIX[locale]}/brand-assets/`)
  })

  it('links no preview hosts directly', () => {
    const files = readdirSync(dir).filter((f) => /\.(ts|tsx|css)$/.test(f) && !f.endsWith('.test.ts'))
    const offenders = files.filter((f) => /netlify\.app|vercel\.app/.test(readFileSync(join(dir, f), 'utf8')))
    expect(offenders).toEqual([])
  })

  it('gives the content the full width on a narrow screen with the rail hidden', () => {
    // The rail leaves the grid below 1000px; the desktop hidden-rail columns would leave the content a zero column.
    const source = readFileSync(join(dir, 'brand-assets.css'), 'utf8')
    const narrow = [...source.matchAll(/@media \(max-width: 62\.5em\) \{([^@]*)/g)].map(([, body]) => body).join('')
    expect(narrow).toMatch(/\.rb-bk\.railoff-on \.layout\s*\{\s*grid-template-columns: minmax\(0, 1fr\)/)
  })

  it('defines every custom property its CSS reads', () => {
    const source = readFileSync(join(dir, 'brand-assets.css'), 'utf8')
    const globals = readFileSync(join(process.cwd(), 'src/app/globals.css'), 'utf8')
    // Set by the root shell (--rb-sans), next/font (--rb-font-dm-mono), or inline by the page.
    const inline = new Set(['--rb-sans', '--rb-font-dm-mono', '--g', '--a', '--r', '--t', '--x', '--d'])
    const read = new Set([...source.matchAll(/var\((--[\w-]+)/g)].map(([, v]) => v))
    const undefinedVars = [...read].filter(
      (v) => !inline.has(v) && !source.includes(`${v}:`) && !globals.includes(`${v}:`)
    )
    expect(undefinedVars).toEqual([])
  })
})
