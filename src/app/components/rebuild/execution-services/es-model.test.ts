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
import { esMetadata } from './es-metadata'
import { ES_DOCS, ES_ROUTES, LAMBDA_CODE } from './es-model'
import { LAMBDA_FRAMES, LAMBDA_LOOP_MS } from './lambda-run'
import { RebuildExecutionServices } from './rebuild-execution-services'
import { rebuildTabTitle } from '@/app/lib/rebuild-share'

const CATALOGS = { en, ja, ko } as const
type CatalogLocale = keyof typeof CATALOGS
const NS = 'execution-services'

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

const dir = join(process.cwd(), 'src/app/components/rebuild/execution-services')

const lookup = (messages: unknown, path: string) =>
  path
    .split('.')
    .reduce<unknown>((o, k) => (o && typeof o === 'object' ? (o as Record<string, unknown>)[k] : undefined), messages)

/** A catalog string as it reads on the page: tags dropped, ICU quotes unescaped. */
const plain = (value: string) => value.replace(/<\/?[a-z0-9]+>/g, '').replace(/''/g, "'")

/** The rendered page's text, entities decoded, tags dropped. */
const pageText = (html: string) =>
  html
    .replace(/<[^>]+>/g, '')
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')

const render = async (locale: CatalogLocale) => renderToStaticMarkup(await RebuildExecutionServices({ locale }))

describe('rebuilt Execution Services page', () => {
  it.each(Object.keys(CATALOGS) as CatalogLocale[])(
    'renders every string of the reference page in %s',
    async (locale) => {
      const html = await render(locale)
      const text = pageText(html)
      // Accessible names live in attributes, not text.
      const attrs = pageText([...html.matchAll(/aria-label="([^"]*)"/g)].map(([, v]) => v).join('\n'))
      const missing = Object.values(keys[NS])
        .filter((k) => !k.startsWith('meta.'))
        // The mark replaces the space after its "[": checked on its own below.
        .filter((k) => k !== 'hero.eyebrow')
        .filter((k) => {
          const value = lookup(CATALOGS[locale][NS], k)
          if (typeof value !== 'string') return true
          const p = plain(value)
          return !text.includes(p) && !attrs.includes(p)
        })
      expect(missing).toEqual([])
    }
  )

  it.each(Object.keys(CATALOGS) as CatalogLocale[])(
    'puts the mark inside the eyebrow brackets and keeps the shared words in %s',
    async (locale) => {
      const html = await render(locale)
      const words = String(lookup(CATALOGS[locale][NS], 'hero.eyebrow')).replace(/^\[\s*/, '')
      expect(html).toMatch(new RegExp(`\\[<svg class="pmark pm-es"[^]*?</svg>${words.replace(/[[\]/]/g, '\\$&')}<`))
      const text = pageText(html)
      for (const key of ['nav.products', 'nav.proofOfStake', 'footer.startBuilding', 'header.language']) {
        expect(text).toContain(plain(String(lookup(CATALOGS[locale].common, key))))
      }
    }
  )

  it.each(Object.keys(CATALOGS) as CatalogLocale[])('has no em dashes in its %s copy', async (locale) => {
    expect(pageText(await render(locale))).not.toContain('—')
  })

  it('renders the finished Lambda run and the first VM language, as the reference markup does', async () => {
    const html = await render('en')
    expect(html).toContain('<span class="rvb-st" data-st="" data-s="idle">Ready</span>')
    expect(html).toContain('<span data-run=""><b>✓</b>Run completed</span>')
    expect(html.match(/<i class="on"><\/i>/g)).toHaveLength(5)
    expect(html).toContain('<span class="rvb-st" data-s="run">Running</span>')
    expect(html).toContain(
      '<div class="rvb-lang" data-rvb-cycle="span" data-ms="2400"><span class="on">Python</span><span>JavaScript</span><span>Go</span></div>'
    )
  })

  it("highlights the Lambda code exactly as the reference's", async () => {
    const html = await render('en')
    const code = html.match(/<div class="rvb-code">([^]*?)<\/div>/)?.[1]
    expect(code).toBe(
      '<span class="ln"><span class="k">async function</span> <span class="f">onEvent</span>(event) {</span>' +
        '<span class="ln">  console.<span class="f">log</span>(<span class="s">&#x27;New event&#x27;</span>, event);</span>' +
        '<span class="ln">  <span class="k">return</span> { processed: <span class="b">true</span> };</span>' +
        '<span class="ln">}</span>'
    )
    expect(LAMBDA_CODE).toHaveLength(4)
  })

  it("runs the Lambda example on the reference's timeline", () => {
    expect(LAMBDA_LOOP_MS).toBe(7800)
    expect(LAMBDA_FRAMES.map((f) => f.t)).toEqual([0, 1000, 2000, 2700, 3400, 4200])
    expect(LAMBDA_FRAMES.map((f) => f.dots)).toEqual([0, 1, 2, 3, 4, 5])
    expect(LAMBDA_FRAMES.map((f) => f.says ?? null)).toEqual([
      'waiting',
      'received',
      'runningFunction',
      null,
      null,
      'completed',
    ])
    expect(LAMBDA_FRAMES.map((f) => f.status ?? null)).toEqual(['idle', null, 'run', null, null, 'idle'])
  })

  it('is reachable in all three languages through the registry, with its own metadata', () => {
    expect(translatedLocalesFor('/execution-services')).toEqual(['en', 'ja', 'ko'])
    for (const locale of ['en', 'ja', 'ko'] as const) {
      const entry = findLocaleMarketingPage('/execution-services', locale)
      expect(entry?.namespace).toBe('rb.execution-services')
      expect(entry?.metadata).toBe(esMetadata)
      expect(placeholderRobots('/execution-services', locale)).toBeUndefined()
    }
    expect(localeAlternates('/execution-services', 'en').languages).toEqual({
      en: 'https://www.orbs.com/execution-services/',
      ja: 'https://www.orbs.com/jp/execution-services/',
      ko: 'https://www.orbs.com/ko/execution-services/',
      'x-default': 'https://www.orbs.com/execution-services/',
    })
  })

  it.each(['en', 'ja', 'ko'] as const)(
    'takes its %s title and description from the catalog, without a second brand',
    async (locale) => {
      const meta = await esMetadata(locale)
      const title = String(lookup(CATALOGS[locale][NS], 'meta.title')).replace(/<\/?wbr>/g, '')
      expect(meta.title).toEqual({ absolute: rebuildTabTitle('/execution-services', locale) })
      expect(title.match(/Orbs$/g)).toHaveLength(1)
      expect(meta.openGraph?.title).toBe(title)
      expect(meta.twitter?.title).toBe(title)
      expect(String(meta.description)).not.toMatch(/<wbr>/)
      expect(meta.alternates?.canonical).toBe(
        `https://www.orbs.com/${locale === 'en' ? '' : locale === 'ja' ? 'jp/' : 'ko/'}execution-services/`
      )
    }
  )

  it('links only to pages that exist, and to the docs through `docsUrl`', async () => {
    const app = join(process.cwd(), 'src/app/(en)')
    const missing = Object.values(ES_ROUTES)
      .filter((r) => r !== '/')
      .filter((r) => !existsSync(join(app, r.replace(/^\/|\/$/g, ''))))
    expect(missing).toEqual([])
    expect(Object.values(ES_DOCS).every((p) => p.startsWith('/'))).toBe(true)
    const html = await render('ko')
    for (const r of ['/ko/', '/ko/overview/', '/ko/pos/', '/ko/contact/']) expect(html).toContain(`href="${r}"`)
    expect(html.match(/\/network\/execution-services"/g)).toHaveLength(2)
  })

  it('links no preview hosts directly', () => {
    const files = readdirSync(dir).filter((f) => /\.(ts|tsx|css)$/.test(f) && !f.endsWith('.test.ts'))
    const offenders = files.filter((f) => /netlify\.app|vercel\.app/.test(readFileSync(join(dir, f), 'utf8')))
    expect(offenders).toEqual([])
  })

  it('stills every endless CSS animation under reduced motion', () => {
    const css = readFileSync(join(dir, 'execution-services.css'), 'utf8')
    const reduced = css.match(/@media \(prefers-reduced-motion: reduce\) \{([^]*?)\n\}/)?.[1] ?? ''
    for (const sel of ['.rb-es .rvb-st::before', '.rb-es .rvb-beat svg', '.rb-es .rvb-moving']) {
      expect(reduced).toContain(sel)
    }
    expect(reduced).toMatch(/animation: none !important/)
  })

  it('draws the hero around the Orbs mark the site serves', async () => {
    const html = await render('en')
    expect(html).toContain('<image href="/rebuild/brand/orbs-mark.svg" x="188" y="198" width="44" height="44">')
    expect(existsSync(join(process.cwd(), 'public/rebuild/brand/orbs-mark.svg'))).toBe(true)
    expect(html.match(/class="rvb-moving"/g)).toHaveLength(3)
    expect(html.match(/class="rvb-node"/g)).toHaveLength(10)
  })
})
