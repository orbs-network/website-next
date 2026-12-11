#!/usr/bin/env node
/**
 * The rebuild's content guard, built-site half (SPEC RB-28). Fetches every
 * rebuilt page in each locale and fails on:
 *   - `noindex` on the page;
 *   - `netlify.app`, `vercel.app`, `data-research`, `[CONFIRM` or
 *     `fonts.googleapis.com` anywhere in the HTML;
 *   - a missing or wrong canonical, or a missing or wrong hreflang (en, ko,
 *     ja and x-default, each naming that locale's page on www.orbs.com).
 *
 *   npm run build && npm run start         # in one terminal
 *   npm run check:content                  # in another
 *
 *   node scripts/check-content.mjs --base https://<preview>.vercel.app
 *   node scripts/check-content.mjs --base https://www.orbs.com          # RB-29, right after launch
 *
 * Previews sit behind Vercel deployment protection. Set
 * VERCEL_AUTOMATION_BYPASS_SECRET to the project's bypass secret and it is
 * sent as `x-vercel-protection-bypass`; it is never printed.
 *
 * `src/content/content-guard.test.ts` is the half CI runs, over the source.
 * This half exists because CI cannot build the site, and the HTML is what a
 * reader and a crawler get: a string assembled at render time, or brought in
 * by a dependency, only shows up here.
 *
 * Until RB-29 switches DOCS_ORIGIN to the final docs host, every page that
 * links the docs fails on `netlify.app`. That is the launch gate working, not
 * a bug in this script.
 */

function arg(name, fallback) {
  const i = process.argv.indexOf(`--${name}`)
  return i === -1 ? fallback : process.argv[i + 1]
}

const BASE = arg('base', 'http://localhost:3000').replace(/\/$/, '')
const CANONICAL_ORIGIN = 'https://www.orbs.com'

/** The rebuilt pages: the SPEC's page map, as Appendix D checks it at launch. */
const PAGES = [
  '',
  'dperps',
  'dspot',
  'execution-services',
  'agentic',
  'institutional',
  'overview',
  'pos',
  'governance',
  'security-and-audits',
  'ecosystem',
  'faq',
  'news',
  'brand-assets',
  'oip10-burn',
]

/** URL prefix per hreflang. Japanese is `ja` in the tag and the legacy `/jp/` in the URL. */
const LOCALES = { en: '', ko: 'ko/', ja: 'jp/' }

const FORBIDDEN = [
  ['netlify.app', /netlify\.app/],
  ['vercel.app', /vercel\.app/],
  ['data-research', /data-research/],
  ['[CONFIRM', /\[CONFIRM/],
  ['fonts.googleapis.com', /fonts\.googleapis\.com/],
]

const pagePath = (prefix, page) => `/${prefix}${page ? `${page}/` : ''}`

/** Every `<link>` and `<meta>` tag in the head, as attribute maps. */
function headTags(html) {
  const head = html.slice(0, html.indexOf('</head>') === -1 ? html.length : html.indexOf('</head>'))
  return [...head.matchAll(/<(link|meta)\b([^>]*)>/gi)].map(([, tag, attrs]) => ({
    tag: tag.toLowerCase(),
    attrs: Object.fromEntries(
      [...attrs.matchAll(/([\w:-]+)="([^"]*)"/g)].map(([, k, v]) => [k.toLowerCase(), v.replaceAll('&amp;', '&')])
    ),
  }))
}

function check(html, page, locale) {
  const problems = []
  const tags = headTags(html)

  const robots = tags.filter((t) => t.tag === 'meta' && /^(robots|googlebot)$/i.test(t.attrs.name ?? ''))
  if (robots.some((t) => /noindex/i.test(t.attrs.content ?? ''))) problems.push('noindex')

  for (const [name, pattern] of FORBIDDEN) if (pattern.test(html)) problems.push(name)

  const expected = (l) => `${CANONICAL_ORIGIN}${pagePath(LOCALES[l], page)}`
  const canonical = tags.filter((t) => t.tag === 'link' && t.attrs.rel === 'canonical').map((t) => t.attrs.href)
  if (canonical.length !== 1 || canonical[0] !== expected(locale)) {
    problems.push(`canonical ${canonical.join(', ') || 'missing'} (want ${expected(locale)})`)
  }

  const alternates = new Map(
    tags
      .filter((t) => t.tag === 'link' && t.attrs.rel === 'alternate' && t.attrs.hreflang)
      .map((t) => [t.attrs.hreflang, t.attrs.href])
  )
  for (const [lang, href] of [...Object.keys(LOCALES).map((l) => [l, expected(l)]), ['x-default', expected('en')]]) {
    if (alternates.get(lang) !== href)
      problems.push(`hreflang ${lang} ${alternates.get(lang) ?? 'missing'} (want ${href})`)
  }

  return problems
}

async function fetchPage(url) {
  const secret = process.env.VERCEL_AUTOMATION_BYPASS_SECRET
  const response = await fetch(url, {
    headers: secret ? { 'x-vercel-protection-bypass': secret } : {},
    redirect: 'manual',
    signal: AbortSignal.timeout(20_000),
  })
  return { status: response.status, html: response.status === 200 ? await response.text() : '' }
}

const failures = []
let checked = 0

for (const page of PAGES) {
  for (const [locale, prefix] of Object.entries(LOCALES)) {
    const url = `${BASE}${pagePath(prefix, page)}`
    let problems
    try {
      const { status, html } = await fetchPage(url)
      problems = status === 200 ? check(html, page, locale) : [`HTTP ${status}`]
    } catch (error) {
      problems = [`fetch failed: ${error instanceof Error ? error.message : String(error)}`]
    }
    checked += 1
    if (problems.length) failures.push(`${url}\n    ${problems.join('\n    ')}`)
  }
}

if (failures.length) {
  console.error(`check:content: ${failures.length} of ${checked} pages failed\n\n${failures.join('\n')}`)
  process.exit(1)
}
console.log(`check:content: ${checked} pages clean (${BASE})`)
