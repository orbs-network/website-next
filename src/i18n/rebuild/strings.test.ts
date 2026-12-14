import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { createTranslator } from 'next-intl'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { DOCS_ORIGIN, PORTAL_URL } from '@/app/lib/site'
import { REDIRECTS } from '@/lib/redirects'
import {
  compile,
  compileFragment,
  decodeEntities,
  LOCALES,
  namespaceFor,
  nest,
  allSegments,
  compileScript,
  MOVED_ROUTES,
  type SourceFile,
  type TagSpec,
} from './compile'
import { breakJapanese, type LineBreakRules } from './linebreak'
import { linkHref, richTags, richTagsFromSpecs, textTags } from './rich'
import { localesFor } from '@/i18n/availability'
import { splitLocale } from '@/i18n/locales'

const dir = join(process.cwd(), 'src/i18n/rebuild')
const sourceDir = join(dir, 'source')
const read = (path: string) => JSON.parse(readFileSync(path, 'utf8'))

const sources: Record<string, SourceFile> = Object.fromEntries(
  readdirSync(sourceDir)
    .filter((f) => f.endsWith('.json') && !f.startsWith('_locale-overrides'))
    .sort()
    .map((f) => [f, read(join(sourceDir, f))])
)
const keys: Record<string, Record<string, string>> = read(join(dir, 'keys.json'))
const rules: LineBreakRules = read(join(dir, 'linebreaks.json'))
const compiled = compile(sources, keys, {
  ja: (m, ns, hash, segment) => breakJapanese(m, ns, hash, segment.where, rules),
})

/** The copy as a reader sees it: no tags, entities decoded, whitespace collapsed. */
const visible = (html: string) =>
  decodeEntities(html.replace(/<[^>]+>/g, ''))
    .replace(/\s+/g, ' ')
    .trim()

describe('rebuild strings', () => {
  it('generated files match the source catalogs (run `npm run rebuild-strings`)', () => {
    expect(read(join(dir, 'tags.json'))).toEqual(compiled.tags)
    for (const locale of LOCALES) {
      const nested = Object.fromEntries(Object.entries(compiled.messages[locale]).map(([ns, m]) => [ns, nest(m)]))
      expect(read(join(process.cwd(), `src/i18n/messages/rebuild/${locale}.json`))).toEqual(nested)
    }
  })

  it('changes no copy: every message renders to exactly the source text', () => {
    // The committed files equal `compiled` (previous test), so formatting the
    // compiled messages through next-intl checks what ships.
    const mismatches: string[] = []
    for (const locale of LOCALES) {
      for (const [file, source] of Object.entries(sources)) {
        const ns = namespaceFor(file)
        for (const [hash, segment] of allSegments(source)) {
          const key = keys[ns]?.[hash] ?? `_${hash}`
          const m = compiled.messages[locale][ns][key]
          const tagNames = [...m.matchAll(/<([a-z0-9]+)>/gi)].map((x) => x[1])
          const passthrough = Object.fromEntries(tagNames.map((n) => [n, (chunks: string) => chunks]))
          // Script strings carry placeholders ({amount}); each renders as itself.
          const args = Object.fromEntries([...m.matchAll(/\{(\w+)\}/g)].map(([whole, name]) => [name, whole]))
          const text = createTranslator({ locale, messages: { m } })
            .markup('m', { ...args, ...passthrough })
            .replace(/\s+/g, ' ')
            .trim()
          if (text !== visible(segment[locale])) mismatches.push(`${locale} ${ns}.${key}: ${text}`)
        }
      }
    }
    expect(mismatches).toEqual([])
  })

  it('carries no temporary or absolute site URLs in message text', () => {
    const all = JSON.stringify(compiled.messages)
    expect(all).not.toMatch(/netlify\.app|vercel\.app|launch\.orbs\.network|www\.orbs\.com|\.html\b/)
  })

  it('links to the same places in every locale', () => {
    const targets = (locale: (typeof LOCALES)[number]) =>
      Object.entries(compiled.tags[locale]).flatMap(([ns, byKey]) =>
        Object.entries(byKey).flatMap(([key, specs]) =>
          Object.values(specs)
            .filter((s): s is Extract<TagSpec, { kind: 'link' }> => s.kind === 'link')
            .map((s) => `${ns}.${key} ${JSON.stringify(s.to)}`)
        )
      )
    const en = targets('en').sort()
    expect(targets('ko').sort()).toEqual(en)
    expect(targets('ja').sort()).toEqual(en)
  })
})

describe('compileFragment', () => {
  it('keeps plain tags and numbers attributed ones', () => {
    const { message, tags } = compileFragment('Run <b>it</b> on <span class="sub">L3</span><br>now')
    expect(message).toBe('Run <b>it</b> on <t0>L3</t0><br></br>now')
    expect(tags).toEqual({ t0: { kind: 'el', el: 'span', className: 'sub' } })
  })

  it('turns site, mockup, docs and portal links into targets, not URLs', () => {
    const { tags } = compileFragment(
      '<a href="https://www.orbs.com/dperps/">a</a><a href="dspot.html#faq">b</a>' +
        '<a href="https://ornate-babka-2c796a.netlify.app/ai/mcp">c</a><a href="https://launch.orbs.network/">d</a>' +
        '<a href="https://staking.orbs.network/">e</a>'
    )
    expect(Object.values(tags).map((t) => t.kind === 'link' && t.to)).toEqual([
      { route: '/dperps/' },
      { route: '/dspot/#faq' },
      { docs: '/ai/mcp' },
      { portal: true },
      { href: 'https://staking.orbs.network/' },
    ])
  })

  it('decodes entities and escapes apostrophes for ICU', () => {
    expect(compileFragment("traders&#8217; funds &middot; Orbs' fee").message).toBe("traders’ funds · Orbs'' fee")
  })

  it('refuses markup it cannot encode faithfully', () => {
    expect(() => compileFragment('<b>open')).toThrow(/Unclosed/)
    expect(() => compileFragment('<b>x</em>')).toThrow(/Mismatched/)
    expect(() => compileFragment('&bogus;')).toThrow(/entity/)
    expect(() => compileFragment('<div class="x">y</div>')).toThrow(/Unsupported/)
    expect(() => compileFragment('<a href="https://launch.orbs.network/apply">x</a>')).toThrow(/root only/)
  })
})

describe('richTags', () => {
  const html = (locale: 'en' | 'ko' | 'ja', message: string) => {
    const { message: m, tags } = compileFragment(message)
    const t = createTranslator({ locale, messages: { m } })
    return renderToStaticMarkup(createElement('p', null, t.rich('m', richTagsFromSpecs(locale, tags))))
  }

  it('renders internal links in the reader locale and external ones in a new tab', () => {
    expect(html('ko', '<a href="https://www.orbs.com/dspot/">x</a>')).toContain('href="/ko/dspot/"')
    expect(html('ko', '<a href="dperps.html">x</a>')).toContain('href="/ko/dperps/"')
    const docs = html('en', '<a href="https://ornate-babka-2c796a.netlify.app/ai">x</a>')
    expect(docs).toContain(`href="${DOCS_ORIGIN}/ai"`)
    expect(docs).toContain('target="_blank"')
    expect(docs).toContain('rel="noopener"')
    expect(html('en', '<a href="https://launch.orbs.network/">x</a>')).toContain(`href="${PORTAL_URL}"`)
  })

  it('sends readers to the English page where their locale has none', () => {
    expect(html('ko', '<a href="https://www.orbs.com/blog/">x</a>')).toContain('href="/blog/"')
    expect(html('ja', '<a href="https://www.orbs.com/blog/">x</a>')).toContain('href="/blog/"')
    // The press archive has had Japanese pages since RB-17.
    expect(html('ja', '<a href="https://www.orbs.com/news/">x</a>')).toContain('href="/jp/news/"')
    // No Japanese venues page; the fragment survives either way.
    expect(html('ja', '<a href="venues.html#chains">x</a>')).toContain('href="/venues/#chains"')
    expect(html('ko', '<a href="venues.html#chains">x</a>')).toContain('href="/ko/venues/#chains"')
    // Security and audits has had a Japanese page since RB-14.
    expect(html('ja', '<a href="security-and-audits.html#reports">x</a>')).toContain(
      'href="/jp/security-and-audits/#reports"'
    )
    // dSPOT has had a Japanese page since RB-07.
    expect(html('ja', '<a href="dspot.html#faq">x</a>')).toContain('href="/jp/dspot/#faq"')
  })

  it('sends a link to a moved page straight to the new one, in the reader locale', () => {
    for (const [from, to] of Object.entries(MOVED_ROUTES)) {
      // Only moves the site actually redirects, so a link to the old URL still lands somewhere.
      expect(REDIRECTS).toContainEqual(
        expect.objectContaining({ from: from.replace(/\/$/, ''), to: to.replace(/\/$/, '') })
      )
    }
    expect(html('ja', '<a href="https://www.orbs.com/governance-blog/">x</a>')).toContain('href="/jp/governance/"')
    expect(html('ko', '<a href="https://www.orbs.com/governance-blog/">x</a>')).toContain('href="/ko/governance/"')
    expect(JSON.stringify(compiled.tags)).not.toContain('/governance-blog/')
  })

  it('produces only internal links that resolve in the reader locale or in English', () => {
    const bad: string[] = []
    for (const locale of LOCALES) {
      for (const byKey of Object.values(compiled.tags[locale])) {
        for (const specs of Object.values(byKey)) {
          for (const s of Object.values(specs)) {
            if (s.kind !== 'link' || !('route' in s.to)) continue
            const href = linkHref(locale, s.to).split('#')[0]
            const { locale: served, pathname } = splitLocale(href)
            if (!localesFor(pathname).includes(served)) bad.push(`${locale} ${href}`)
          }
        }
      }
    }
    expect(bad).toEqual([])
  })

  it('keeps the staking fallback in the markup for the live value to replace', () => {
    expect(html('en', '<span data-staking="total">1.1B</span> staked')).toBe(
      '<p><span data-staking="total">1.1B</span> staked</p>'
    )
  })

  it('gives plain text for every message, with no markup or break hints', () => {
    const bad: string[] = []
    for (const locale of LOCALES) {
      for (const [file, source] of Object.entries(sources)) {
        const ns = namespaceFor(file)
        for (const [hash, segment] of allSegments(source)) {
          const key = keys[ns]?.[hash] ?? `_${hash}`
          const m = compiled.messages[locale][ns][key]
          const args = Object.fromEntries([...m.matchAll(/\{(\w+)\}/g)].map(([whole, name]) => [name, whole]))
          // Arguments last: a count renders as its placeholder, so the text compares with the source.
          const text = createTranslator({ locale, messages: { m } }).markup('m', {
            ...textTags(locale, ns, key),
            ...args,
          })
          if (text.replace(/\s+/g, '') !== visible(segment[locale]).replace(/\s+/g, ''))
            bad.push(`${locale} ${ns}.${key}`)
        }
      }
    }
    expect(bad).toEqual([])
  })

  it('finds the specs for a real catalog message', () => {
    const [ns, byKey] = Object.entries(compiled.tags.ko).find(([, k]) =>
      Object.values(k).some((s) => Object.values(s).some((x) => x.kind === 'link' && 'route' in x.to))
    )!
    const key = Object.keys(byKey)[0]
    expect(Object.keys(richTags('ko', ns, key))).toEqual(expect.arrayContaining(Object.keys(byKey[key])))
  })
})

describe('script and CSS text', () => {
  it('keeps placeholders as arguments and escapes the rest as copy', () => {
    expect(compileScript('{amount} / month')).toBe('{amount} / month')
    expect(compileScript("Fill 5,982 USDC &lt; 6,000, it's {k} of {n}")).toBe(
      "Fill 5,982 USDC < 6,000, it''s {k} of {n}"
    )
    expect(() => compileScript('Copy <b>now</b>')).toThrow(/Markup/)
    expect(() => compileScript('{ amount }')).toThrow(/Braces/)
  })

  it('formats with its arguments in every locale', () => {
    for (const locale of LOCALES) {
      const m = compiled.messages[locale].common._a71a6e2965
      expect(createTranslator({ locale, messages: { m } })('m', { amount: '$5' })).toContain('$5')
    }
  })

  it('gives each catalog hash one text across sections', () => {
    const same = { en: 'A', ko: 'A', ja: 'A', where: 'p' }
    expect(allSegments({ segments: { h: same }, js: { h: { ...same, where: 'script' } } })).toHaveLength(1)
    expect(() => allSegments({ segments: { h: same }, js: { h: { ...same, ko: 'B', where: 'script' } } })).toThrow(
      /different text/
    )
  })
})
