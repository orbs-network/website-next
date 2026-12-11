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
import { agenticMetadata } from './agentic-metadata'
import { AGENTIC_CHAINS, AGENTIC_DOCS, AGENTIC_ROUTES, AGENTIC_VENUES, TOOL_WHO } from './agentic-model'
import { SESSION_REST_MS, sessionPlan } from './agentic-terminal'
import { orbFrame } from './verify-orb'
import { RebuildAgentic } from './rebuild-agentic'
import { rebuildTabTitle } from '@/app/lib/rebuild-share'

const CATALOGS = { en, ja, ko } as const
type CatalogLocale = keyof typeof CATALOGS
const NS = 'agentic'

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

const dir = join(process.cwd(), 'src/app/components/rebuild/agentic')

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

const render = async (locale: CatalogLocale) => renderToStaticMarkup(await RebuildAgentic({ locale }))

describe('rebuilt Agentic page', () => {
  it.each(Object.keys(CATALOGS) as CatalogLocale[])(
    'renders every string of the reference page in %s',
    async (locale) => {
      const html = await render(locale)
      const text = pageText(html)
      // Accessible names live in attributes, not text.
      const attrs = decode([...html.matchAll(/aria-label="([^"]*)"/g)].map(([, v]) => v).join('\n'))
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
      expect(html).toMatch(
        new RegExp(`\\[<svg class="pmark pm-agentic"[^]*?</svg>${words.replace(/[[\]/.]/g, '\\$&')}<`)
      )
      const text = pageText(html)
      for (const key of ['nav.docs', 'script.swipe']) {
        expect(text).toContain(plain(String(lookup(CATALOGS[locale].common, key))))
      }
    }
  )

  it.each(Object.keys(CATALOGS) as CatalogLocale[])('has no em dashes in its %s copy', async (locale) => {
    const html = await render(locale)
    expect(pageText(html)).not.toContain('—')
    expect(decode(html)).not.toMatch(/(aria-label|data-paused)="[^"]*—/)
  })

  it.each(Object.keys(CATALOGS) as CatalogLocale[])(
    "labels the paused session with the shared catalog's words in %s (SPEC RB-09)",
    async (locale) => {
      const html = await render(locale)
      const label = String(lookup(CATALOGS[locale].common, 'css.paused'))
      const example = plain(String(lookup(CATALOGS[locale][NS], 'terminal.example')))
      expect(decode(html)).toContain(`<em data-paused="${label}"`)
      expect(decode(html)).toMatch(new RegExp(`data-paused="${label}"[^>]*>${example}</em>`))
      const css = readFileSync(join(dir, 'agentic.css'), 'utf8')
      expect(css).toContain('.rb-agentic .terminal.cc.cc-paused .cc-tb em::after {\n  content: attr(data-paused);')
      expect(css).not.toMatch(/paused";/)
    }
  )

  it('renders the finished session, as the reference markup does', async () => {
    const html = await render('en')
    expect(html).toContain('<div class="terminal cc" data-cc="" role="img" aria-label=')
    expect(html).not.toMatch(/cc-run|cc-h\b|cc-pend|cc-paused/)
    const steps = [...html.matchAll(/<div class="cc-s ([^"]*)"/g)].map(([, c]) => c)
    expect(steps).toEqual([
      'cc-u',
      'cc-a cc-opt',
      'cc-t',
      'cc-t',
      'cc-a',
      'cc-t cc-opt',
      'cc-a cc-ask',
      'cc-t',
      'cc-t',
      'cc-a cc-fin',
    ])
    expect(html).toContain(`<span class="cc-type">${en.agentic.terminal.prompt}</span>`)
    expect(html).toContain('<span class="cc-k">└</span><span>orderHash 0x9f2c...7d41</span>')
  })

  it("plays the session on the reference's timeline", () => {
    const plan = sessionPlan('a b', [
      { index: 2, kind: 'tool' },
      { index: 4, kind: 'say' },
      { index: 6, kind: 'ask' },
    ])
    expect(plan).toEqual([
      { ms: 400, act: 'open' },
      { ms: 22, act: 'type', chars: 1 },
      { ms: 40, act: 'type', chars: 2 },
      { ms: 22, act: 'type', chars: 3 },
      { ms: 350, act: 'typed' },
      { ms: 650, act: 'pend', step: 2 },
      { ms: 850, act: 'resolve', step: 2 },
      { ms: 700, act: 'show', step: 4 },
      { ms: 650, act: 'pend', step: 6 },
      { ms: 1500, act: 'resolve', step: 6 },
      { ms: SESSION_REST_MS, act: 'again' },
    ])
    expect(SESSION_REST_MS).toBe(9000)
  })

  it('renders the verification steps unlit and the diagram whole, as the reference markup does', async () => {
    const html = await render('en')
    expect(html).toContain('<div class="r10-vf" data-r10-follow=".ip-flow &gt; div" data-pauses-itself="">')
    expect(html).toContain('<div class="ip-flow" data-ip-cycle=".ip-flow &gt; div" data-ms="2400">')
    expect(html.match(/<svg class="sg[^"]*"/g)).toHaveLength(2)
    expect(html).not.toMatch(/data-step=/)
    expect(html).not.toContain('r23-stepnav')
    expect(html.match(/<span class="n">0[1-4]<\/span>/g)).toHaveLength(4)
  })

  it('says "Orbs Agentic 도구" for the second step in Korean only, as the reference overrides it', async () => {
    const override = overrides.ko.text.find((t) => t.page === 'agentic' && t.element === 'span.who')
    expect(override).toEqual({ page: 'agentic', element: 'span.who', from: TOOL_WHO.en, to: TOOL_WHO.ko })
    expect(await render('ko')).toContain(`<span class="who">${TOOL_WHO.ko}</span>`)
    expect(await render('en')).toContain(`<span class="who">${TOOL_WHO.en}</span>`)
    // Latin text in a Japanese page says it is English (#103).
    expect(await render('ja')).toContain(`<span class="who" lang="en">${TOOL_WHO.en}</span>`)
  })

  it('shows the staked figure as the reference does before the live value arrives', async () => {
    expect(pageText(await render('en'))).toContain('1.1B')
    expect(pageText(await render('ko'))).toContain('1.1B')
    expect(pageText(await render('ja'))).toContain('11億')
    expect(pageText(await render('ja'))).not.toContain('1.1B')
  })

  it('turns an icosahedron for the oracle, at both diagram sizes', async () => {
    for (const diagram of ['wide', 'tall'] as const) {
      const frame = orbFrame(diagram, 0.6)
      expect(frame.lines).toHaveLength(30)
      expect(frame.points).toHaveLength(12)
      expect(orbFrame(diagram, 1.2).lines[0]).not.toEqual(frame.lines[0])
    }
    const html = await render('en')
    expect(html).toContain('data-r21-geo="640,112,29,1"')
    expect(html).toContain('data-r21-geo="70,330,29,1"')
  })

  it('is reachable in all three languages through the registry, with its own metadata', () => {
    expect(translatedLocalesFor('/agentic')).toEqual(['en', 'ja', 'ko'])
    for (const locale of ['en', 'ja', 'ko'] as const) {
      const entry = findLocalePageMeta('/agentic', locale)
      expect(entry?.namespace).toBe('rb.agentic')
      expect(entry?.metadata).toBe(agenticMetadata)
      expect(placeholderRobots('/agentic', locale)).toBeUndefined()
    }
    expect(localeAlternates('/agentic', 'en').languages).toEqual({
      en: 'https://www.orbs.com/agentic/',
      ja: 'https://www.orbs.com/jp/agentic/',
      ko: 'https://www.orbs.com/ko/agentic/',
      'x-default': 'https://www.orbs.com/agentic/',
    })
  })

  it.each(['en', 'ja', 'ko'] as const)(
    'takes its %s title and description from the catalog, without a second brand',
    async (locale) => {
      const meta = await agenticMetadata(locale)
      const title = String(lookup(CATALOGS[locale][NS], 'meta.title')).replace(/<\/?wbr>/g, '')
      expect(meta.title).toEqual({ absolute: rebuildTabTitle('/agentic', locale) })
      expect(title.match(/Orbs$/g)).toHaveLength(1)
      expect(meta.openGraph?.title).toBe(title)
      expect(meta.twitter?.title).toBe(title)
      expect(String(meta.description)).not.toMatch(/<wbr>/)
      expect(meta.alternates?.canonical).toBe(
        `https://www.orbs.com/${locale === 'en' ? '' : locale === 'ja' ? 'jp/' : 'ko/'}agentic/`
      )
    }
  )

  it('links only to pages that exist, and to the docs through `docsUrl`', async () => {
    const app = join(process.cwd(), 'src/app/(en)')
    const missing = Object.values(AGENTIC_ROUTES)
      .filter((r) => r !== '/')
      .filter((r) => !existsSync(join(app, r.replace(/^\/|\/$/g, ''))))
    expect(missing).toEqual([])
    expect(Object.values(AGENTIC_DOCS).every((p) => p.startsWith('/'))).toBe(true)
    const html = await render('ko')
    for (const r of ['/ko/', '/ko/ai/skills/spot-advanced-swap-orders/', '/ko/contact/']) {
      expect(html).toContain(`href="${r}"`)
    }
    // Get started, twice; the docs: chains, and the three ways in.
    expect(html.match(/href="\/ko\/ai\/skills\/spot-advanced-swap-orders\/"/g)).toHaveLength(2)
    for (const p of ['/ai"', '/ai/skill"', '/ai/mcp"']) expect(html).toContain(p)
    // Every link off the site opens in a new tab.
    const external = [...html.matchAll(/<a [^>]*href="https?:[^"]*"[^>]*>/g)].map(([a]) => a)
    expect(external.length).toBeGreaterThanOrEqual(5)
    for (const a of external) expect(a).toMatch(/target="_blank" rel="noopener"/)
  })

  it('links no preview hosts directly', () => {
    const files = readdirSync(dir).filter((f) => /\.(ts|tsx|css)$/.test(f) && !f.endsWith('.test.ts'))
    const offenders = files.filter((f) => /netlify\.app|vercel\.app/.test(readFileSync(join(dir, f), 'utf8')))
    expect(offenders).toEqual([])
  })

  it('names each venue in either theme', async () => {
    const html = await render('en')
    for (const v of AGENTIC_VENUES) {
      expect(html).toContain(`role="img" aria-label="${v.name}"`)
    }
    // On a Korean page the Latin names are marked English (#103).
    expect(await render('ko')).toContain(`role="img" aria-label="THENA" lang="en"`)
    // Both images are decoration under the named wordmark: one of them is always display: none (#400).
    expect(html.match(/<img class="thm-[ld][^"]*"[^>]*alt=""/g)).toHaveLength(AGENTIC_VENUES.length * 2)
  })

  it('serves every chain icon and venue wordmark it names', () => {
    const pub = join(process.cwd(), 'public')
    const files = [...AGENTIC_CHAINS.map((c) => c.src), ...AGENTIC_VENUES.flatMap((v) => [v.light, v.dark])].filter(
      (src) => !existsSync(join(pub, src))
    )
    expect(files).toEqual([])
    expect(AGENTIC_CHAINS).toHaveLength(8)
    expect(AGENTIC_VENUES.map((v) => v.name)).toEqual(['PancakeSwap', 'SushiSwap', 'THENA', 'QuickSwap', 'SpookySwap'])
  })

  it('defines every custom property its CSS reads', () => {
    const css = readFileSync(join(dir, 'agentic.css'), 'utf8')
    const globals = readFileSync(join(process.cwd(), 'src/app/globals.css'), 'utf8')
    // Set inline by the markup (`--h`, `--g`) or by the root shell (`--rb-sans`).
    const inline = new Set(['--h', '--g', '--rb-sans'])
    const read = new Set([...css.matchAll(/var\((--[\w-]+)/g)].map(([, v]) => v))
    const undefinedVars = [...read].filter(
      (v) => !inline.has(v) && !css.includes(`${v}:`) && !globals.includes(`${v}:`)
    )
    expect(undefinedVars).toEqual([])
  })

  it('stills the CSS animations it cannot stop by script under reduced motion', () => {
    const css = readFileSync(join(dir, 'agentic.css'), 'utf8')
    const reduced = [...css.matchAll(/@media \(prefers-reduced-motion: reduce\) \{([^]*?)\n\}/g)]
      .map(([, body]) => body)
      .join('\n')
    // The diagram's spin and comets, and the swipe cue. The session's blinks only run under `.cc-run`,
    // which the script never adds under reduced motion.
    for (const sel of ['.rb-agentic .sg *', '.rb-agentic .r16b-cue .t b']) expect(reduced).toContain(sel)
    for (const [, rule] of css.matchAll(/\n([^\n{}]+)\{[^}]*animation: rba-cc-blink/g)) {
      expect(rule).toContain('.cc-run')
    }
  })
})
