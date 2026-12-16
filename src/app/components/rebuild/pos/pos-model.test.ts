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
import { posMetadata } from './pos-metadata'
import {
  GUARDIAN_PORTAL,
  POS_CONTRACTS,
  POS_DOCS,
  POS_ROUTES,
  RING_DELEGATORS,
  RING_GUARDIAN_COUNT,
  RING_GUARDIANS,
  RING_LIT,
  RING_SPOKES,
  RING_STEP,
  STAKING_APP,
} from './pos-model'
import { RebuildPos } from './rebuild-pos'
import { rebuildTabTitle } from '@/app/lib/rebuild-share'

const CATALOGS = { en, ja, ko } as const
type CatalogLocale = keyof typeof CATALOGS
const NS = 'pos'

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

const dir = join(process.cwd(), 'src/app/components/rebuild/pos')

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

const render = async (locale: CatalogLocale) => renderToStaticMarkup(await RebuildPos({ locale }))

describe('rebuilt Proof of Stake page', () => {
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
    const html = await render(locale)
    const text = pageText(html)
    for (const key of ['nav.network', 'nav.proofOfStake']) {
      expect(text).toContain(plain(String(lookup(CATALOGS[locale].common, key))))
    }
    // The title is the menu's own name for the page.
    expect(html).toContain(`<h1>${plain(String(lookup(CATALOGS[locale].common, 'nav.proofOfStake')))}</h1>`)
  })

  it.each(Object.keys(CATALOGS) as CatalogLocale[])('has no em dashes in its %s copy', async (locale) => {
    const html = await render(locale)
    expect(pageText(html)).not.toContain('—')
    expect(decode(html)).not.toMatch(/aria-label="[^"]*—/)
  })

  it('draws the committee ring as one labelled image, every third Guardian lit', async () => {
    const html = await render('en')
    expect(html).toContain(`<div class="ip-ring" data-ip-ring="" role="img" aria-label="${en.pos.committee.label}"`)
    expect(html.match(/<polygon class="g( on)?"/g)).toHaveLength(RING_GUARDIAN_COUNT)
    expect(html.match(/<polygon class="g on"/g)).toHaveLength(
      Array.from({ length: RING_GUARDIAN_COUNT }, (_, i) => i).filter(RING_LIT).length
    )
    expect(html.match(/<line class="ln"/g)).toHaveLength(3 * RING_GUARDIAN_COUNT)
    expect(html.match(/<circle class="d"/g)).toHaveLength(3 * RING_GUARDIAN_COUNT)
    expect(html.match(/<line class="r21-spoke"/g)).toHaveLength(RING_GUARDIAN_COUNT)
    // The CSS paints the ring with these two gradients.
    expect(html).toContain('id="r21dPosG"')
    expect(html).toContain('id="r21dPosS"')
    expect(html).toContain('<g class="r21-geo" data-r21-geo="220,208,40,2">')
  })

  it('pulses every Guardian on the ring in turn', () => {
    const seen = new Set(Array.from({ length: RING_GUARDIAN_COUNT }, (_, n) => (n * RING_STEP) % RING_GUARDIAN_COUNT))
    expect(seen.size).toBe(RING_GUARDIAN_COUNT)
  })

  it('draws one Guardian per elected seat, 21, at the reference geometry', () => {
    expect(RING_GUARDIAN_COUNT).toBe(21)
    expect(RING_DELEGATORS).toHaveLength(3 * RING_GUARDIAN_COUNT)
    expect(RING_SPOKES).toHaveLength(RING_GUARDIAN_COUNT)
    expect(RING_GUARDIANS).toHaveLength(RING_GUARDIAN_COUNT)
    // The top Guardian is where the reference puts it.
    expect(RING_DELEGATORS[0]).toEqual({ x1: '220.0', y1: '70.0', x2: '203.4', y2: '24.7' })
    expect(RING_DELEGATORS[1]).toEqual({ x1: '220.0', y1: '70.0', x2: '220.0', y2: '14.0' })
    expect(RING_SPOKES[0]).toBe('220.0 140.0 220.0 81.0')
    expect(RING_GUARDIANS[0]).toBe('220.0,80.5 210.9,64.8 229.1,64.8')
    // Every spoke runs out from the core at r 80 to r 139, and every triangle's tip sits at r 139.5,
    // evenly spaced round the ring: the reference's radii, with 21 seats instead of its 22.
    const r = (x: string, y: string) => Math.hypot(Number(x) - 220, Number(y) - 220)
    const angle = (x: string, y: string) => Math.atan2(Number(y) - 220, Number(x) - 220)
    RING_SPOKES.forEach((spoke, i) => {
      const [x1, y1, x2, y2] = spoke.split(' ')
      expect(r(x1, y1)).toBeCloseTo(80, 0)
      expect(r(x2, y2)).toBeCloseTo(139, 0)
      const want = -Math.PI / 2 + (2 * Math.PI * i) / RING_GUARDIAN_COUNT
      expect(Math.cos(angle(x2, y2) - want)).toBeCloseTo(1, 4)
    })
    RING_GUARDIANS.forEach((points, i) => {
      const [x, y] = points.split(' ')[0].split(',')
      expect(r(x, y)).toBeCloseTo(139.5, 0)
      const want = -Math.PI / 2 + (2 * Math.PI * i) / RING_GUARDIAN_COUNT
      expect(Math.cos(angle(x, y) - want)).toBeCloseTo(1, 4)
    })
  })

  it('shows the staking fallbacks until the live figures load, in each language', async () => {
    expect(await render('en')).toContain('<span class="fig"><span data-staking="total">1.1B</span></span>')
    expect(await render('ja')).toContain('<span data-staking="total">11億</span>')
    expect(await render('en')).toContain('<span data-staking="committee">21</span>')
  })

  it('keeps names and figures the same in every language', async () => {
    for (const locale of ['en', 'ko', 'ja'] as const) {
      const html = await render(locale)
      for (const name of ['6.66%', '2019', '10%', '1/3', '2/3', 'V1', 'V2.5', 'staking.orbs.network', 'ORBS L3']) {
        expect(html, `${name} in ${locale}`).toMatch(new RegExp(`>${name.replace(/\./g, '\\.')}<`))
      }
    }
    // Latin text in a Korean or Japanese page says it is English (#103).
    expect(await render('ko')).toContain('<span class="y" lang="en">V2.5</span>')
    expect(await render('ja')).toContain('<span class="u" lang="en">orbs-ethereum-contracts-v2</span>')
  })

  it('is reachable in all three languages through the registry, with its own metadata', () => {
    expect(translatedLocalesFor('/pos')).toEqual(['en', 'ja', 'ko'])
    for (const locale of ['en', 'ja', 'ko'] as const) {
      const entry = findLocalePageMeta('/pos', locale)
      expect(entry?.namespace).toBe('rb.pos')
      expect(entry?.metadata).toBe(posMetadata)
      expect(placeholderRobots('/pos', locale)).toBeUndefined()
    }
    expect(localeAlternates('/pos', 'en').languages).toEqual({
      en: 'https://www.orbs.com/pos/',
      ja: 'https://www.orbs.com/jp/pos/',
      ko: 'https://www.orbs.com/ko/pos/',
      'x-default': 'https://www.orbs.com/pos/',
    })
  })

  it.each(['en', 'ja', 'ko'] as const)(
    'takes its %s title and description from the catalog, without a second brand',
    async (locale) => {
      const meta = await posMetadata(locale)
      const title = String(lookup(CATALOGS[locale][NS], 'meta.title')).replace(/<\/?wbr>/g, '')
      expect(meta.title).toEqual({ absolute: rebuildTabTitle('/pos', locale) })
      expect(title.match(/Orbs$/g)).toHaveLength(1)
      expect(meta.openGraph?.title).toBe(title)
      expect(meta.twitter?.title).toBe(title)
      expect(String(meta.description)).not.toMatch(/<wbr>/)
      expect(meta.alternates?.canonical).toBe(
        `https://www.orbs.com/${locale === 'en' ? '' : locale === 'ja' ? 'jp/' : 'ko/'}pos/`
      )
    }
  )

  it('links only to pages that exist, and to the docs through `docsUrl`', async () => {
    const app = join(process.cwd(), 'src/app/(en)')
    // `/PolygonStakingDate/` is a blog post, served by `[slug]`; the link-integrity test keeps it in its list.
    const missing = Object.values(POS_ROUTES)
      .filter((r) => r !== '/' && r !== POS_ROUTES.polygonStaking)
      .filter((r) => {
        const path = r.replace(/^\/|\/$/g, '')
        const paper = path.match(/^white-papers\/(.+)$/)
        if (paper)
          return !readFileSync(join(process.cwd(), 'src/content/pages/white-papers.ts'), 'utf8').includes(
            `slug: '${paper[1]}'`
          )
        return !existsSync(join(app, path))
      })
    expect(missing).toEqual([])
    expect(readFileSync(join(process.cwd(), 'src/content/link-integrity.test.ts'), 'utf8')).toContain(
      "'/PolygonStakingDate'"
    )
    expect(POS_DOCS).toBe('/network/staking')
    const html = await render('ko')
    for (const r of ['/ko/', '/ko/overview/', '/ko/governance/', '/ko/tetra-orbs-staking-wallet-tutorial/']) {
      expect(html).toContain(`href="${r}"`)
    }
    // Every link off the site opens in a new tab: the staking app, the Guardian portal, the docs and the contracts.
    const external = [...html.matchAll(/<a [^>]*href="https?:[^"]*"[^>]*>/g)].map(([a]) => a)
    for (const a of external) expect(a).toMatch(/target="_blank" rel="noopener"/)
    const hrefs = external.map((a) => a.match(/href="([^"]+)"/)?.[1])
    expect(hrefs.filter((h) => h === STAKING_APP)).toHaveLength(4)
    expect(hrefs.filter((h) => h === GUARDIAN_PORTAL)).toHaveLength(4)
    expect(hrefs).toContain(POS_CONTRACTS)
    expect(hrefs).toContain('https://staking.orbs.network/?p=/guardians')
    expect(hrefs.some((h) => h?.endsWith(POS_DOCS))).toBe(true)
    expect(external).toHaveLength(11)
  })

  it('links no preview hosts directly', () => {
    const files = readdirSync(dir).filter((f) => /\.(ts|tsx|css)$/.test(f) && !f.endsWith('.test.ts'))
    const offenders = files.filter((f) => /netlify\.app|vercel\.app/.test(readFileSync(join(dir, f), 'utf8')))
    expect(offenders).toEqual([])
  })

  it('defines every custom property its CSS reads', () => {
    const css = readFileSync(join(dir, 'pos.css'), 'utf8')
    const globals = readFileSync(join(process.cwd(), 'src/app/globals.css'), 'utf8')
    // Set inline by the markup (`--n`) or by the root shell (`--rb-sans`).
    const inline = new Set(['--n', '--rb-sans'])
    const read = new Set([...css.matchAll(/var\((--[\w-]+)/g)].map(([, v]) => v))
    const undefinedVars = [...read].filter(
      (v) => !inline.has(v) && !css.includes(`${v}:`) && !globals.includes(`${v}:`)
    )
    expect(undefinedVars).toEqual([])
  })

  it('stills the Guardians under reduced motion', () => {
    const css = readFileSync(join(dir, 'pos.css'), 'utf8')
    const reduced = [...css.matchAll(/@media \(prefers-reduced-motion: reduce\) \{([^]*?)\n\}/g)]
      .map(([, body]) => body)
      .join('\n')
    expect(reduced).toContain('.rb-pos .ip-ring .g')
  })
})
