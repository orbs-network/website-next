#!/usr/bin/env node
/**
 * A keyboard pass over every rebuilt page, in each locale and both themes
 * (SPEC RB-26). Tabs from the top of the page to the end and fails when:
 *   - the first Tab does not land on the skip link, or the skip link does not
 *     move focus into `<main>`;
 *   - a focused element shows no focus indicator, or one thinner than the 2px
 *     ring the spec asks for. An indicator is a visible outline, or a
 *     box-shadow shaped like a ring (no offset, a spread, a visible colour); a
 *     drop shadow is not one;
 *   - focus lands on something invisible (zero size, or `visibility: hidden`)
 *     that is not the skip link;
 *   - focus gets stuck (the same element twice in a row) or trapped (back to
 *     an earlier element that is not where the walk began);
 *   - the page does not answer 200.
 *
 *   npm run check:keyboard [-- --base <url>] [--pages dperps,faq] [--themes dark]
 *
 * It cannot judge what a person does: whether the order makes sense, whether a
 * control does what it says. RB-28's sign-off is the manual pass; this makes
 * sure that pass starts from a page with nothing mechanically broken.
 *
 * Runs in system Chrome (`channel: 'chrome'`).
 */

import { chromium } from 'playwright'

function arg(name, fallback) {
  const i = process.argv.indexOf(`--${name}`)
  return i === -1 ? fallback : process.argv[i + 1]
}

const BASE = arg('base', 'http://localhost:3000').replace(/\/$/, '')
const ALL_PAGES = [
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
const PAGES = arg('pages', null)?.split(',') ?? ALL_PAGES
/** URL prefixes: `--locales en,ko,jp` (English has none). */
const LOCALES = (arg('locales', null)?.split(',') ?? ['en', 'ko', 'jp']).map((l) => (l === 'en' ? '' : `${l}/`))
const THEMES = arg('themes', 'light,dark').split(',')
/** Enough for the longest page; a page with more stops than this fails rather than passing unchecked. */
const MAX_STOPS = 400

/** Runs in the page: what has focus and how it is drawn. */
async function describeFocus() {
  // Into open shadow roots: the burn tracker renders in one, and the host alone says nothing.
  let el = document.activeElement
  while (el?.shadowRoot?.activeElement) el = el.shadowRoot.activeElement
  if (!el || el === document.body) return null
  // A ring that eases in (`transition: 0.2s` on every property) is measured once it has arrived.
  const transitions = el.getAnimations().filter((a) => a instanceof CSSTransition)
  await Promise.race([
    Promise.all(transitions.map((a) => a.finished.catch(() => {}))),
    new Promise((resolve) => setTimeout(resolve, 1000)),
  ])
  const cs = getComputedStyle(el)
  const visible = (color) => !/^rgba\(.*,\s*0\)$/.test(color) && color !== 'transparent'
  const rect = el.getBoundingClientRect()
  const tag = el.tagName.toLowerCase()
  const name = (el.getAttribute('aria-label') || el.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 40)
  const cls = typeof el.className === 'string' && el.className ? `.${el.className.trim().split(/\s+/)[0]}` : ''
  return {
    id: `${tag}${el.id ? `#${el.id}` : cls} "${name}"`,
    // A stable identity for the stuck check: the element itself, by its path.
    path: (() => {
      const parts = []
      for (let n = el; n && n !== document.documentElement; n = n.parentElement ?? n.getRootNode().host) {
        const siblings = n.parentElement?.children ?? n.parentNode?.children ?? []
        parts.unshift(`${n.tagName}:${[...siblings].indexOf(n)}`)
      }
      return parts.join('/')
    })(),
    skip: el.matches('a[href="#main"]'),
    inMain: !!(el.closest('main') ?? el.getRootNode().host?.closest('main')),
    outline: cs.outlineStyle !== 'none' && visible(cs.outlineColor) ? parseFloat(cs.outlineWidth) : 0,
    ring: Math.max(
      0,
      ...(cs.boxShadow === 'none' ? [] : cs.boxShadow.split(/,(?![^(]*\))/)).map((shadow) => {
        const [x, y, , spread = 0] = [...shadow.matchAll(/(-?[\d.]+)px/g)].map((m) => parseFloat(m[1]))
        const color = shadow.match(/rgba?\([^)]*\)/)?.[0]
        return x === 0 && y === 0 && color && visible(color) ? spread : 0
      })
    ),
    invisible: rect.width === 0 || rect.height === 0 || cs.visibility === 'hidden',
  }
}

const browser = await chromium.launch({ channel: 'chrome' })
const secret = process.env.VERCEL_AUTOMATION_BYPASS_SECRET
const failures = []
let checked = 0

for (const theme of THEMES) {
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    colorScheme: theme,
    // The motion pass is separate; here a still page keeps focus styles readable.
    reducedMotion: 'reduce',
    extraHTTPHeaders: secret ? { 'x-vercel-protection-bypass': secret } : {},
  })
  await context.addInitScript((t) => {
    window.localStorage.setItem('theme', t)
    // Answered, so the banner is not the last stop on every page.
    window.localStorage.setItem('orbs.analytics-consent.v1', 'denied')
  }, theme)
  const page = await context.newPage()

  for (const p of PAGES) {
    for (const prefix of LOCALES) {
      const url = `${BASE}/${prefix}${p ? `${p}/` : ''}`
      checked += 1
      const problems = []
      let stopCount = 0
      try {
        const response = await page.goto(url, { waitUntil: 'load', timeout: 45_000 })
        if (response?.status() !== 200) throw new Error(`HTTP ${response?.status()}`)
        await page.waitForTimeout(500)

        await page.keyboard.press('Tab')
        const first = await page.evaluate(describeFocus)
        if (!first?.skip) problems.push(`first Tab lands on ${first?.id ?? 'nothing'}, not the skip link`)
        else {
          await page.keyboard.press('Enter')
          await page.keyboard.press('Tab')
          const after = await page.evaluate(describeFocus)
          if (!after?.inMain) problems.push(`skip link then Tab lands on ${after?.id ?? 'nothing'}, outside <main>`)
          await page.goto(url, { waitUntil: 'load', timeout: 45_000 })
          await page.waitForTimeout(300)
        }

        const seen = new Set()
        let start = null
        let previous = null
        let stops = 0
        for (; stops < MAX_STOPS; stops++) {
          await page.keyboard.press('Tab')
          const f = await page.evaluate(describeFocus)
          if (!f) break // focus left the document: the end of the page
          if (previous === f.path) {
            problems.push(`focus stuck on ${f.id}`)
            break
          }
          if (f.path === start) break // wrapped round to the start
          if (seen.has(f.path)) {
            problems.push(`focus trapped: Tab returns to ${f.id}`)
            break
          }
          start ??= f.path
          seen.add(f.path)
          previous = f.path
          if (f.skip) continue
          if (f.invisible) problems.push(`focus on an invisible element: ${f.id}`)
          else if (!f.outline && !f.ring) problems.push(`no focus indicator: ${f.id}`)
          else if (Math.max(f.outline, f.ring) < 2)
            problems.push(`focus ring ${Math.max(f.outline, f.ring)}px: ${f.id}`)
        }
        stopCount = stops
        if (stops === MAX_STOPS) problems.push(`more than ${MAX_STOPS} tab stops; not checked to the end`)
      } catch (error) {
        problems.push(error instanceof Error ? error.message.split('\n')[0] : String(error))
      }
      process.stderr.write(`${problems.length ? 'FAIL' : 'ok  '} ${theme} ${url} (${stopCount} stops)\n`)
      if (problems.length) failures.push(`${theme} ${url}\n    ${[...new Set(problems)].join('\n    ')}`)
    }
  }
  await context.close()
}

await browser.close()

if (failures.length) {
  console.error(`check:keyboard: ${failures.length} of ${checked} page views failed\n\n${failures.join('\n')}`)
  process.exit(1)
}
console.log(`check:keyboard: ${checked} page views clean (${BASE})`)
