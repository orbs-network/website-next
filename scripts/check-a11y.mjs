#!/usr/bin/env node
/**
 * axe over every rebuilt page, in each locale and both themes (SPEC RB-26):
 * fails on any serious or critical violation.
 *
 *   npm run build && npm run start      # in one terminal
 *   npm run check:a11y                  # in another
 *
 *   node scripts/check-a11y.mjs --base https://<preview>.vercel.app
 *   node scripts/check-a11y.mjs --pages dperps,faq --themes dark
 *
 * Previews sit behind Vercel deployment protection: set
 * VERCEL_AUTOMATION_BYPASS_SECRET and it is sent, as a header, to the preview's
 * own origin only (`preview-bypass.mjs`), never printed.
 *
 * The component stories already run axe in CI through the Storybook a11y
 * addon. This covers what a story cannot: a whole page as composed, with the
 * real header, footer and consent banner, in each theme.
 *
 * Runs in system Chrome (`channel: 'chrome'`), like the visual review.
 */

import fs from 'node:fs'
import { createRequire } from 'node:module'
import { chromium } from 'playwright'
import { bypassPreview } from './preview-bypass.mjs'

function arg(name, fallback) {
  const i = process.argv.indexOf(`--${name}`)
  return i === -1 ? fallback : process.argv[i + 1]
}

const BASE = arg('base', 'http://localhost:3000').replace(/\/$/, '')

/** The rebuilt pages: the SPEC's page map, as `check-content.mjs` lists it. */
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

/**
 * Text WCAG 1.4.3 exempts from contrast, which axe cannot tell apart: a
 * logotype (marked `data-logotype`), and text that is part of a picture (inside
 * `role="img"`, whose accessible name carries the meaning, such as the dSPOT
 * signing window dimming the step it has not reached). Contrast findings there
 * are dropped; every other rule still applies to them.
 */
const CONTRAST_EXEMPT = '[data-logotype], [role="img"]'

/** WCAG 2.2 A and AA, which is what the spec's "AA" means today. */
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']
const FAIL_ON = new Set(['serious', 'critical'])

const require = createRequire(import.meta.url)
const AXE = fs.readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8')

const browser = await chromium.launch({ channel: 'chrome' })
const failures = []
let checked = 0

for (const theme of THEMES) {
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    colorScheme: theme,
  })
  await bypassPreview(context, BASE)
  // next-themes reads its own key before the system preference.
  await context.addInitScript((t) => window.localStorage.setItem('theme', t), theme)
  const page = await context.newPage()

  for (const p of PAGES) {
    for (const prefix of LOCALES) {
      const url = `${BASE}/${prefix}${p ? `${p}/` : ''}`
      checked += 1
      try {
        // `load`, not `networkidle`: the live-data pages poll, so the network never idles.
        const response = await page.goto(url, { waitUntil: 'load', timeout: 45_000 })
        await page.waitForTimeout(800)
        if (response?.status() !== 200) {
          failures.push(`${theme} ${url}\n    HTTP ${response?.status()}`)
          continue
        }
        await page.addScriptTag({ content: AXE })
        const violations = await page.evaluate(
          async ({ tags, exempt }) => {
            const { violations } = await window.axe.run(document, { runOnly: { type: 'tag', values: tags } })
            const inExempt = (node) =>
              node.target.length === 1 && document.querySelector(node.target[0])?.closest(exempt)
            return violations
              .map((v) => (v.id === 'color-contrast' ? { ...v, nodes: v.nodes.filter((n) => !inExempt(n)) } : v))
              .filter((v) => v.nodes.length)
          },
          { tags: TAGS, exempt: CONTRAST_EXEMPT }
        )
        const bad = violations.filter((v) => FAIL_ON.has(v.impact))
        process.stderr.write(`${bad.length ? 'FAIL' : 'ok  '} ${theme} ${url}\n`)
        if (bad.length) {
          const lines = bad.flatMap((v) => [
            `${v.impact} ${v.id}: ${v.help} (${v.nodes.length})`,
            ...v.nodes
              .slice(0, 4)
              .map((n) => `  ${n.target.join(' ')}${n.any[0]?.message ? ` -- ${n.any[0].message}` : ''}`),
          ])
          failures.push(`${theme} ${url}\n    ${lines.join('\n    ')}`)
        }
      } catch (error) {
        failures.push(`${theme} ${url}\n    ${error instanceof Error ? error.message.split('\n')[0] : String(error)}`)
      }
    }
  }
  await context.close()
}

await browser.close()

if (failures.length) {
  console.error(`check:a11y: ${failures.length} of ${checked} page views failed\n\n${failures.join('\n')}`)
  process.exit(1)
}
console.log(`check:a11y: ${checked} page views clean (${BASE})`)
