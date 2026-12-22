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
import { GOVERNANCE_POST_SLUGS } from '@/content/shared/governance'
import { governanceMetadata } from './governance-metadata'
import { GOVERNANCE_ROUTES, LEDGER, OIP_DWELL_MS, OIPS_REPO, REEL, SNAPSHOT_SPACE } from './governance-model'
import { RebuildGovernance } from './rebuild-governance'
import { rebuildTabTitle } from '@/app/lib/rebuild-share'

const CATALOGS = { en, ja, ko } as const
type CatalogLocale = keyof typeof CATALOGS
const NS = 'governance'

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

const dir = join(process.cwd(), 'src/app/components/rebuild/governance')
const css = () => readFileSync(join(dir, 'governance.css'), 'utf8')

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

const render = async (locale: CatalogLocale) => renderToStaticMarkup(await RebuildGovernance({ locale }))

/** The slugs of every blog post the committed Contentful snapshot holds. */
const snapshotSlugs = () => {
  const posts = JSON.parse(
    readFileSync(join(process.cwd(), 'src/app/lib/contentful-snapshot/blog-posts.json'), 'utf8')
  ) as unknown
  const slugs = new Set<string>()
  const walk = (v: unknown) => {
    if (Array.isArray(v)) v.forEach(walk)
    else if (v && typeof v === 'object') {
      const o = v as Record<string, unknown>
      if (typeof o.slug === 'string') slugs.add(o.slug)
      Object.values(o).forEach(walk)
    }
  }
  walk(posts)
  return slugs
}

const ledgerPosts = LEDGER.flatMap(({ rows }) => rows.flatMap((r) => (r.post === undefined ? [] : [r.post])))

describe('rebuilt Governance page', () => {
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
    for (const key of ['nav.network', 'nav.governance']) {
      expect(text).toContain(plain(String(lookup(CATALOGS[locale].common, key))))
    }
    // The paused counter's prefix, read by the CSS from `data-paused`.
    expect(decode(html)).toContain(`data-paused="${lookup(CATALOGS[locale].common, 'css.pausedPrefix')}"`)
  })

  it.each(Object.keys(CATALOGS) as CatalogLocale[])('has no em dashes in its %s copy', async (locale) => {
    const html = await render(locale)
    expect(pageText(html)).not.toContain('—')
    expect(decode(html)).not.toMatch(/aria-label="[^"]*—/)
  })

  it('renders the reel live with OIP-1 showing, one bar and one item per proposal', async () => {
    const html = await render('en')
    expect(html).toContain(
      `<div class="rvc-oips live" data-rvc-oips="" role="region" aria-roledescription="carousel" aria-label="${en.governance.reel.label}"`
    )
    expect(html.match(/<li data-n="\d+"/g)).toHaveLength(REEL.length)
    expect(html).toContain('<li data-n="1" class="on">')
    expect(html.match(/class="on"/g)).toHaveLength(1)
    expect(html.match(/<button type="button" aria-label="Show OIP-\d+"/g)).toHaveLength(REEL.length)
    expect(html).toContain('<b>1</b> / 11')
    expect(html).toContain('aria-pressed="false"')
    // Nothing is hidden from assistive technology before the script knows motion is allowed.
    expect(html).not.toContain('aria-hidden="true">OIP')
    expect(html).not.toMatch(/<li[^>]*aria-hidden/)
    // OIP-4 is the one rejected proposal.
    expect(html).toContain('<span class="oipn">OIP-4</span><span class="st no">Rejected</span>')
    expect(html.match(/class="st no"/g)).toHaveLength(2)
  })

  it('times the reel from one figure, in the model and the CSS', () => {
    expect(OIP_DWELL_MS).toBe(6500)
    expect(css()).toContain(`animation: rbg-fill ${OIP_DWELL_MS / 1000}s linear forwards`)
  })

  it('gates the live reel on motion being allowed, and keeps reduced motion static', () => {
    const source = css()
    // Every `.live` rule sits inside a no-preference block.
    const outside = source
      .replace(/\/\*[^]*?\*\//g, '')
      .replace(/@media[^{]*prefers-reduced-motion: no-preference[^{]*\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}/g, '')
      .split('\n')
      .filter((line) => line.includes('.live'))
    expect(outside).toEqual([])
    const reduced = [...source.matchAll(/@media \(prefers-reduced-motion: reduce\) \{([^]*?)\n\}/g)]
      .map(([, body]) => body)
      .join('\n')
    // The counter and the controls go; the list of all eleven stays.
    expect(reduced).toContain('.rb-governance .rvc-oips .ct')
    expect(reduced).toContain('.rb-governance .r7-ctl')
    // The fill animates a transform only, so the compositor can run it alone.
    expect(source).toMatch(
      /@keyframes rbg-fill \{\s*from \{\s*transform: scaleX\(0\);\s*\}\s*to \{\s*transform: scaleX\(1\);\s*\}\s*\}/
    )
  })

  it('is reachable in all three languages through the registry, with its own metadata', () => {
    expect(translatedLocalesFor('/governance')).toEqual(['en', 'ja', 'ko'])
    for (const locale of ['en', 'ja', 'ko'] as const) {
      const entry = findLocalePageMeta('/governance', locale)
      expect(entry?.namespace).toBe('rb.governance')
      expect(entry?.metadata).toBe(governanceMetadata)
      expect(placeholderRobots('/governance', locale)).toBeUndefined()
    }
    expect(localeAlternates('/governance', 'en').languages).toEqual({
      en: 'https://www.orbs.com/governance/',
      ja: 'https://www.orbs.com/jp/governance/',
      ko: 'https://www.orbs.com/ko/governance/',
      'x-default': 'https://www.orbs.com/governance/',
    })
  })

  it.each(['en', 'ja', 'ko'] as const)(
    'takes its %s title and description from the catalog, without a second brand',
    async (locale) => {
      const meta = await governanceMetadata(locale)
      const title = String(lookup(CATALOGS[locale][NS], 'meta.title')).replace(/<\/?wbr>/g, '')
      expect(meta.title).toEqual({ absolute: rebuildTabTitle('/governance', locale) })
      expect(title.match(/Orbs$/g)).toHaveLength(1)
      expect(meta.openGraph?.title).toBe(title)
      expect(meta.twitter?.title).toBe(title)
      expect(String(meta.description)).not.toMatch(/<wbr>/)
      expect(meta.alternates?.canonical).toBe(
        `https://www.orbs.com/${locale === 'en' ? '' : locale === 'ja' ? 'jp/' : 'ko/'}governance/`
      )
    }
  )

  it('links every post the retired governance index listed, and OIP-9 to OIP-11', () => {
    for (const slug of GOVERNANCE_POST_SLUGS) expect(ledgerPosts).toContain(slug)
    expect(ledgerPosts).toContain('OIP-9-Passes-Over-350M-ORBS-Vote-to-Establish-the-Orbs-DAO')
    expect(ledgerPosts).toContain('oip-10-season-1-tokenomics-token-burn')
    expect(ledgerPosts).toContain('oip-11-approval-of-lfg-orbs-as-a-certified-guardian')
    expect(ledgerPosts).toHaveLength(GOVERNANCE_POST_SLUGS.length + 3)
  })

  it('links only posts that exist, spelled as Contentful spells them', () => {
    // Post slugs are case sensitive: `/oip-9-.../` would not find `OIP-9-...`.
    const slugs = snapshotSlugs()
    expect(ledgerPosts.filter((slug) => !slugs.has(slug))).toEqual([])
  })

  it('links only to pages that exist', async () => {
    const app = join(process.cwd(), 'src/app/(en)')
    const missing = Object.values(GOVERNANCE_ROUTES)
      .filter((r) => r !== '/')
      .filter((r) => !existsSync(join(app, r.replace(/^\/|\/$/g, ''))))
    expect(missing).toEqual([])
    const html = await render('ko')
    for (const r of ['/ko/', '/ko/overview/', '/ko/pos/']) expect(html).toContain(`href="${r}"`)
    // Blog posts have no Korean or Japanese pages: they stay at the English root.
    for (const slug of ledgerPosts) expect(html).toContain(`href="/${slug}/"`)
    expect(html).not.toContain('/governance-blog')
  })

  it('opens every link off the site in a new tab', async () => {
    const html = await render('en')
    const external = [...html.matchAll(/<a [^>]*href="https?:[^"]*"[^>]*>/g)].map(([a]) => a)
    for (const a of external) expect(a).toMatch(/target="_blank" rel="noopener"/)
    const hrefs = external.map((a) => decode(a.match(/href="([^"]+)"/)?.[1] ?? ''))
    // Hero, reel foot and closing.
    expect(hrefs.filter((h) => h === SNAPSHOT_SPACE)).toHaveLength(3)
    // Hero and ledger head.
    expect(hrefs.filter((h) => h === OIPS_REPO)).toHaveLength(2)
    expect(hrefs.filter((h) => h.startsWith(`${OIPS_REPO}/issues/`)).sort()).toEqual(
      [1, 8, 9].map((n) => `${OIPS_REPO}/issues/${n}`)
    )
    expect(external).toHaveLength(8)
  })

  it('keeps names and figures the same in every language', async () => {
    for (const locale of ['en', 'ko', 'ja'] as const) {
      const html = await render(locale)
      for (const name of ['GitHub', 'Snapshot', 'Orbs DAO', 'orbs-network.eth', 'OIP-11', 'OIP-0', '2026']) {
        expect(html, `${name} in ${locale}`).toMatch(new RegExp(`>${name.replace(/\./g, '\\.')}<`))
      }
    }
    // Latin text in a Korean or Japanese page says it is English (#103).
    expect(await render('ko')).toContain('<span class="who" lang="en">GitHub</span>')
    expect(await render('ja')).toContain('<span class="id" lang="en">OIP-11</span>')
  })

  it('links no preview hosts directly', () => {
    const files = readdirSync(dir).filter((f) => /\.(ts|tsx|css)$/.test(f) && !f.endsWith('.test.ts'))
    const offenders = files.filter((f) => /netlify\.app|vercel\.app/.test(readFileSync(join(dir, f), 'utf8')))
    expect(offenders).toEqual([])
  })

  it('defines every custom property its CSS reads', () => {
    const source = css()
    const globals = readFileSync(join(process.cwd(), 'src/app/globals.css'), 'utf8')
    // Set inline by the reel (`--p`) or by the root shell (`--rb-sans`).
    const inline = new Set(['--p', '--rb-sans'])
    const read = new Set([...source.matchAll(/var\((--[\w-]+)/g)].map(([, v]) => v))
    const undefinedVars = [...read].filter(
      (v) => !inline.has(v) && !source.includes(`${v}:`) && !globals.includes(`${v}:`)
    )
    expect(undefinedVars).toEqual([])
  })
})
