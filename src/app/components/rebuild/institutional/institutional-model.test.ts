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
import overrides from '@/i18n/rebuild/source/_locale-overrides.json'
import { findLocalePageMeta } from '@/app/marketing/page-meta'
import { institutionalMetadata } from './institutional-metadata'
import {
  FLOW_FILLED,
  FLOW_SLICES,
  INSTITUTIONAL_DOCS,
  INSTITUTIONAL_ROUTES,
  INSTITUTIONAL_SIGNERS,
  INSTITUTIONAL_VENUES,
  VOLUME_FIGURE,
} from './institutional-model'
import { RebuildInstitutional } from './rebuild-institutional'
import { rebuildTabTitle } from '@/app/lib/rebuild-share'
import { INTEGRATION_COUNTS } from '@/content/shared/integrations'

const CATALOGS = { en, ja, ko } as const
type CatalogLocale = keyof typeof CATALOGS
const NS = 'institutional'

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

const dir = join(process.cwd(), 'src/app/components/rebuild/institutional')

const lookup = (messages: unknown, path: string) =>
  path
    .split('.')
    .reduce<unknown>((o, k) => (o && typeof o === 'object' ? (o as Record<string, unknown>)[k] : undefined), messages)

/** A catalog string as it reads on the page: tags dropped, ICU quotes unescaped, counts filled in. */
const plain = (value: string) =>
  value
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

/** The rendered page's text, entities decoded, tags dropped. */
const pageText = (html: string) => decode(html.replace(/<[^>]+>/g, ''))

const render = async (locale: CatalogLocale) => renderToStaticMarkup(await RebuildInstitutional({ locale }))

describe('rebuilt Institutional page', () => {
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
    for (const key of ['nav.institutional', 'nav.securityAndAudits', 'script.swipe']) {
      expect(text).toContain(plain(String(lookup(CATALOGS[locale].common, key))))
    }
  })

  it.each(Object.keys(CATALOGS) as CatalogLocale[])('has no em dashes in its %s copy', async (locale) => {
    const html = await render(locale)
    expect(pageText(html)).not.toContain('—')
    expect(decode(html)).not.toMatch(/aria-label="[^"]*—/)
  })

  it('renders the execution flow with two steps done and the third under way, as the reference does', async () => {
    const html = await render('en')
    expect(html).toContain('<div class="rvc-xf" role="img" aria-label="Example execution flow')
    const steps = [...html.matchAll(/<li class="(done|now)"><span class="n">(\d)<\/span>/g)].map(
      ([, c, n]) => `${n}${c}`
    )
    expect(steps).toEqual(['1done', '2done', '3now'])
    expect(html.match(/<span class="s">Done<\/span>/g)).toHaveLength(2)
    expect(html).toContain('<span class="s">Executing</span>')
    expect(html).toContain('<b>5 of 24</b>')
    expect(html).toContain('<i style="width:20.8%"></i>')
    expect([FLOW_FILLED, FLOW_SLICES]).toEqual([5, 24])
    // The Korean and Japanese counts are the catalog's, not built from the numbers.
    expect(await render('ja')).toContain(`<b lang="en">${plain(ja.institutional.flow.count)}</b>`)
  })

  it('renders the hero mesh running, with the lit route the packet follows', async () => {
    const html = await render('en')
    expect(html).toContain('<div class="r13-arch r21-ihub" data-r13-anim="" data-pauses-itself="" aria-hidden="true">')
    expect(html).not.toContain('r13-off')
    expect(html.match(/<line class="ih-ax"/g)).toHaveLength(6)
    expect(html.match(/<g class="ih-mesh">([^]*?)<\/g>/)?.[1].match(/<line /g)).toHaveLength(24)
    expect(html).toContain(
      '<polyline class="ih-route" points="183.3,246.7 263.3,393.3 343.3,540 423.3,686.7 583.3,686.7"'
    )
    const lit = [...html.matchAll(/<circle cx="[\d.]+" cy="[\d.]+" r="3.2" style="--i:(\d)"/g)].map(([, i]) => i)
    expect(lit).toEqual(['0', '1', '2', '3', '4'])
    expect(html).toContain('<circle class="ih-pk" cx="183.3" cy="246.7" r="4"')
  })

  it('writes the volume figure as 億ドル in Japanese, as the reference overrides it', async () => {
    expect(overrides.ja.number_formats['dollar figures like $14B+']).toContain(VOLUME_FIGURE.ja)
    expect(await render('en')).toContain(`<span class="fig">${VOLUME_FIGURE.en}</span>`)
    // A Latin figure in a Korean page says it is English (#103).
    expect(await render('ko')).toContain(`<span class="fig" lang="en">${VOLUME_FIGURE.en}</span>`)
    expect(await render('ja')).toContain(`<span class="fig">${VOLUME_FIGURE.ja}</span>`)
    expect(pageText(await render('ja'))).not.toContain('$14B+')
  })

  it("keeps product names, tickers and the signers' names the same in every language", async () => {
    for (const locale of ['en', 'ko', 'ja'] as const) {
      const html = await render(locale)
      for (const name of [
        'dTWAP',
        'dLIMIT',
        'dSLTP',
        'Swap Aggregator',
        'AMM',
        'ETH',
        'USDC',
        ...INSTITUTIONAL_SIGNERS,
      ]) {
        expect(html, `${name} in ${locale}`).toMatch(new RegExp(`>${name}<`))
      }
    }
    // Latin text in a Japanese page says it is English (#103).
    expect(await render('ja')).toContain('<h3 lang="en">dTWAP</h3>')
  })

  it('is reachable in all three languages through the registry, with its own metadata', () => {
    expect(translatedLocalesFor('/institutional')).toEqual(['en', 'ja', 'ko'])
    for (const locale of ['en', 'ja', 'ko'] as const) {
      const entry = findLocalePageMeta('/institutional', locale)
      expect(entry?.namespace).toBe('rb.institutional')
      expect(entry?.metadata).toBe(institutionalMetadata)
      expect(placeholderRobots('/institutional', locale)).toBeUndefined()
    }
    expect(localeAlternates('/institutional', 'en').languages).toEqual({
      en: 'https://www.orbs.com/institutional/',
      ja: 'https://www.orbs.com/jp/institutional/',
      ko: 'https://www.orbs.com/ko/institutional/',
      'x-default': 'https://www.orbs.com/institutional/',
    })
  })

  it.each(['en', 'ja', 'ko'] as const)(
    'takes its %s title and description from the catalog, without a second brand',
    async (locale) => {
      const meta = await institutionalMetadata(locale)
      const title = String(lookup(CATALOGS[locale][NS], 'meta.title')).replace(/<\/?wbr>/g, '')
      expect(meta.title).toEqual({ absolute: rebuildTabTitle('/institutional', locale) })
      expect(title.match(/Orbs$/g)).toHaveLength(1)
      expect(meta.openGraph?.title).toBe(title)
      expect(meta.twitter?.title).toBe(title)
      expect(String(meta.description)).not.toMatch(/<wbr>/)
      expect(meta.alternates?.canonical).toBe(
        `https://www.orbs.com/${locale === 'en' ? '' : locale === 'ja' ? 'jp/' : 'ko/'}institutional/`
      )
    }
  )

  it('links only to pages that exist, and to the docs through `docsUrl`', async () => {
    const app = join(process.cwd(), 'src/app/(en)')
    const missing = Object.values(INSTITUTIONAL_ROUTES)
      .filter((r) => r !== '/')
      .filter((r) => !existsSync(join(app, r.replace(/^\/|\/$/g, ''))))
    expect(missing).toEqual([])
    expect(Object.values(INSTITUTIONAL_DOCS).every((p) => p.startsWith('/dspot/'))).toBe(true)
    const html = await render('ko')
    for (const r of ['/ko/', '/ko/contact/', '/ko/security-and-audits/']) expect(html).toContain(`href="${r}"`)
    // Talk to the team, twice; Security and audits: the closing button and the Reports link.
    expect(html.match(/href="\/ko\/contact\/"/g)).toHaveLength(2)
    expect(html.match(/href="\/ko\/security-and-audits\/"/g)).toHaveLength(2)
    for (const p of Object.values(INSTITUTIONAL_DOCS)) expect(html).toContain(`${p}"`)
    // Every link off the site opens in a new tab.
    const external = [...html.matchAll(/<a [^>]*href="https?:[^"]*"[^>]*>/g)].map(([a]) => a)
    expect(external).toHaveLength(5)
    for (const a of external) expect(a).toMatch(/target="_blank" rel="noopener"/)
    // Security and audits has had a Japanese page since RB-14.
    expect(await render('ja')).toContain('href="/jp/security-and-audits/"')
    expect(await render('ja')).toContain('href="/jp/contact/"')
  })

  it('links no preview hosts directly', () => {
    const files = readdirSync(dir).filter((f) => /\.(ts|tsx|css)$/.test(f) && !f.endsWith('.test.ts'))
    const offenders = files.filter((f) => /netlify\.app|vercel\.app/.test(readFileSync(join(dir, f), 'utf8')))
    expect(offenders).toEqual([])
  })

  it('names each venue in either theme', async () => {
    const html = await render('en')
    for (const v of INSTITUTIONAL_VENUES) {
      expect(html).toContain(`role="img" aria-label="${v.name}"`)
    }
    // On a Korean page the Latin names are marked English (#103).
    expect(await render('ko')).toContain(`role="img" aria-label="THENA" lang="en"`)
    // Both images are decoration under the named wordmark: one of them is always display: none.
    expect(html.match(/<img class="thm-[ld][^"]*"[^>]*alt=""/g)).toHaveLength(INSTITUTIONAL_VENUES.length * 2)
  })

  it('serves every venue wordmark it names', () => {
    const pub = join(process.cwd(), 'public')
    const files = INSTITUTIONAL_VENUES.flatMap((v) => [v.light, v.dark]).filter((src) => !existsSync(join(pub, src)))
    expect(files).toEqual([])
    expect(INSTITUTIONAL_VENUES.map((v) => v.name)).toEqual([
      'PancakeSwap',
      'SushiSwap',
      'QuickSwap',
      'Blackhole',
      'THENA',
    ])
  })

  it('defines every custom property its CSS reads', () => {
    const css = readFileSync(join(dir, 'institutional.css'), 'utf8')
    const globals = readFileSync(join(process.cwd(), 'src/app/globals.css'), 'utf8')
    // Set inline by the markup (`--h`, `--i`, `--n`) or by the root shell (`--rb-sans`).
    const inline = new Set(['--h', '--i', '--n', '--rb-sans'])
    const read = new Set([...css.matchAll(/var\((--[\w-]+)/g)].map(([, v]) => v))
    const undefinedVars = [...read].filter(
      (v) => !inline.has(v) && !css.includes(`${v}:`) && !globals.includes(`${v}:`)
    )
    expect(undefinedVars).toEqual([])
  })

  it('stills the hero mesh and the swipe cue under reduced motion, and stops the mesh off screen', () => {
    const css = readFileSync(join(dir, 'institutional.css'), 'utf8')
    const reduced = [...css.matchAll(/@media \(prefers-reduced-motion: reduce\) \{([^]*?)\n\}/g)]
      .map(([, body]) => body)
      .join('\n')
    for (const sel of ['.rb-institutional .r21-ihub .ih-pk', '.rb-institutional .r16b-cue .t b']) {
      expect(reduced).toContain(sel)
    }
    expect(css).toMatch(
      /\.rb-institutional \.r13-arch\.r13-off \*,\n\.rb-institutional \.r13-arch\.r13-off \{\n {2}animation-play-state: paused/
    )
  })
})
