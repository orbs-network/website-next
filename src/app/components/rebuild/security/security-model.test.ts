import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { createTranslator, type AbstractIntlMessages } from 'next-intl'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'
import { DOCS_ORIGIN } from '@/app/lib/site'
import en from '@/i18n/messages/rebuild/en.json'
import ja from '@/i18n/messages/rebuild/ja.json'
import ko from '@/i18n/messages/rebuild/ko.json'
import { localeAlternates, placeholderRobots, translatedLocalesFor } from '@/i18n/availability'
import keys from '@/i18n/rebuild/keys.json'
import { findLocaleMarketingPage } from '@/app/marketing/registry'
import { RebuildSecurity } from './rebuild-security'
import { securityMetadata } from './security-metadata'
import { EARLIER_AUDITS, JUMP_SECTIONS, NETWORK_STATUS, SECURITY_ROUTES, SOURCES, SPOT_AUDITS } from './security-model'
import { rebuildTabTitle } from '@/app/lib/rebuild-share'

const CATALOGS = { en, ja, ko } as const
type CatalogLocale = keyof typeof CATALOGS
const NS = 'security-and-audits'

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

const dir = join(process.cwd(), 'src/app/components/rebuild/security')
const css = () => readFileSync(join(dir, 'security.css'), 'utf8')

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

const render = async (locale: CatalogLocale) => renderToStaticMarkup(await RebuildSecurity({ locale }))

/** One section of the rendered page, by id. */
const section = (html: string, id: string) => html.match(new RegExp(`<section[^>]*id="${id}"[\\s\\S]*?</section>`))![0]

describe('rebuilt Security and audits page', () => {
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
    for (const key of ['nav.network', 'nav.securityAndAudits']) {
      expect(text).toContain(plain(String(lookup(CATALOGS[locale].common, key))))
    }
  })

  it.each(Object.keys(CATALOGS) as CatalogLocale[])('has no em dashes in its %s copy', async (locale) => {
    const html = await render(locale)
    expect(pageText(html)).not.toContain('—')
    expect(decode(html)).not.toMatch(/aria-label="[^"]*—/)
  })

  it('keeps the current dSPOT reports apart from the earlier spot-contract reports', async () => {
    const html = await render('en')
    const current = section(html, 'spotAudits')
    const earlier = section(html, 'earlierAudits')
    for (const { href } of SPOT_AUDITS) {
      expect(current).toContain(`href="${href}"`)
      expect(earlier).not.toContain(href)
    }
    for (const { href } of EARLIER_AUDITS) {
      expect(earlier).toContain(`href="${href}"`)
      expect(current).not.toContain(href)
    }
    for (const { href } of SOURCES) expect(section(html, 'sources')).toContain(`href="${href}"`)
  })

  it('links the audit reports the site has always linked, and no others', () => {
    // The reference and the page this replaced agree on every one of these.
    expect([...SPOT_AUDITS, ...EARLIER_AUDITS].map(({ href }) => href)).toEqual([
      'https://github.com/orbs-network/spot/blob/HEAD/Audit-AstraSec.pdf',
      'https://github.com/orbs-network/spot/blob/HEAD/Audit2-AstraSec.pdf',
      'https://github.com/orbs-network/twap/blob/master/Audit-Report-PeckShield.pdf',
      'https://github.com/orbs-network/twap/blob/master/Audit-Report-RDAuditors.pdf',
    ])
  })

  it('jumps to sections that exist, in the order they appear', async () => {
    const html = await render('en')
    const ids = [...html.matchAll(/<section[^>]* id="([^"]+)"/g)].map(([, id]) => id)
    expect(ids).toEqual([...JUMP_SECTIONS])
    for (const id of JUMP_SECTIONS) expect(html).toContain(`<a href="#${id}"`)
  })

  it('renders the staking figures live, with the fallback in the markup', async () => {
    const html = await render('en')
    // The body copy's figure and the facts row's two.
    expect(pageText(html)).toContain('1.1B ORBS is staked')
    expect(html.match(/<span data-staking="total">1\.1B<\/span>/g)).toHaveLength(2)
    expect(html).toContain('<span class="fig"><span data-staking="committee">22</span></span>')
    expect(pageText(await render('ja'))).toContain('11億ORBS')
  })

  it('is reachable in all three languages through the registry, with its own metadata', () => {
    expect(translatedLocalesFor('/security-and-audits')).toEqual(['en', 'ja', 'ko'])
    for (const locale of ['en', 'ja', 'ko'] as const) {
      const entry = findLocaleMarketingPage('/security-and-audits', locale)
      expect(entry?.namespace).toBe('rb.security-and-audits')
      expect(entry?.metadata).toBe(securityMetadata)
      expect(placeholderRobots('/security-and-audits', locale)).toBeUndefined()
    }
    expect(localeAlternates('/security-and-audits', 'en').languages).toEqual({
      en: 'https://www.orbs.com/security-and-audits/',
      ja: 'https://www.orbs.com/jp/security-and-audits/',
      ko: 'https://www.orbs.com/ko/security-and-audits/',
      'x-default': 'https://www.orbs.com/security-and-audits/',
    })
  })

  it.each(['en', 'ja', 'ko'] as const)(
    'takes its %s title and description from the catalog, without a second brand',
    async (locale) => {
      const meta = await securityMetadata(locale)
      const title = String(lookup(CATALOGS[locale][NS], 'meta.title')).replace(/<\/?wbr>/g, '')
      expect(meta.title).toEqual({ absolute: rebuildTabTitle('/security-and-audits', locale) })
      expect(title.match(/Orbs$/g)).toHaveLength(1)
      expect(meta.openGraph?.title).toBe(title)
      expect(meta.twitter?.title).toBe(title)
      expect(String(meta.description)).not.toMatch(/<wbr>/)
      expect(meta.alternates?.canonical).toBe(
        `https://www.orbs.com/${locale === 'en' ? '' : locale === 'ja' ? 'jp/' : 'ko/'}security-and-audits/`
      )
    }
  )

  it('links only to pages that exist, in the reader locale', async () => {
    const app = join(process.cwd(), 'src/app/(en)')
    const missing = Object.values(SECURITY_ROUTES)
      .filter((r) => r !== '/')
      .filter((r) => !existsSync(join(app, r.replace(/^\/|\/$/g, ''))))
    expect(missing).toEqual([])
    const ko = await render('ko')
    for (const r of ['/ko/', '/ko/overview/', '/ko/pos/', '/ko/contact/']) expect(ko).toContain(`href="${r}"`)
    const jp = await render('ja')
    for (const r of ['/jp/', '/jp/overview/', '/jp/pos/', '/jp/contact/']) expect(jp).toContain(`href="${r}"`)
  })

  it('opens every link off the site in a new tab, the docs through `docsUrl`', async () => {
    const html = await render('en')
    const external = [...html.matchAll(/<a [^>]*href="https?:[^"]*"[^>]*>/g)].map(([a]) => a)
    for (const a of external) expect(a).toMatch(/target="_blank" rel="noopener"/)
    const hrefs = external.map((a) => decode(a.match(/href="([^"]+)"/)?.[1] ?? ''))
    expect(hrefs).toEqual([
      NETWORK_STATUS,
      ...SPOT_AUDITS.map((r) => r.href),
      ...EARLIER_AUDITS.map((r) => r.href),
      ...SOURCES.map((r) => r.href),
      `${DOCS_ORIGIN}/`,
    ])
  })

  it('keeps names and addresses the same in every language', async () => {
    for (const locale of ['en', 'ko', 'ja'] as const) {
      const html = await render(locale)
      for (const name of ['[ dSPOT ]', 'PeckShield', 'RD Auditors', 'Orbs L3', 'github.com/orbs-network', 'GitHub ↗']) {
        expect(html, `${name} in ${locale}`).toContain(`>${name}<`)
      }
    }
    // Latin text in a Korean or Japanese page says it is English (#103).
    expect(await render('ko')).toContain('<span class="who" lang="en">PeckShield</span>')
    expect(await render('ja')).toContain('<span class="meta" lang="en">github.com/orbs-network/spot</span>')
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
