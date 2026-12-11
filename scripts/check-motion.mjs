#!/usr/bin/env node
/**
 * The motion half of SPEC RB-26, over every rebuilt page in each locale:
 *
 *   reduced   With `prefers-reduced-motion: reduce`, nothing keeps moving once
 *             the page has settled: no looping CSS animation running, no
 *             requestAnimationFrame loop, no script still changing the DOM.
 *   offscreen With motion allowed, scrolled to the top: no looping CSS
 *             animation runs on an element wholly outside the viewport.
 *   hidden    With motion allowed, after the tab reports itself hidden: no
 *             script keeps changing the DOM. (Browsers already stop rAF and
 *             CSS in a hidden tab; timers are the thing that carries on.)
 *
 * A page that does not answer 200 fails, rather than passing for being still.
 *
 *   npm run check:motion [-- --base <url>] [--pages home,dspot] [--locales en]
 *
 * Theme does not change what moves, so one theme is checked. Figures fetched
 * live (staking numbers, burn tracker) may change the DOM once on arrival;
 * a single change is tolerated, a stream of them is not.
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
const PAGES = (arg('pages', null)?.split(',') ?? ALL_PAGES).map((p) => (p === 'home' ? '' : p))
/** URL prefixes: `--locales en,ko,jp` (English has none). */
const LOCALES = (arg('locales', null)?.split(',') ?? ['en', 'ko', 'jp']).map((l) => (l === 'en' ? '' : `${l}/`))

/** How long the page gets to settle, then how long it is watched. */
const SETTLE_MS = 2500
const WATCH_MS = 3000
/** DOM changes tolerated in the watch window: one late live-data render, with its text and attribute updates. */
const MUTATION_ALLOWANCE = 6
/** rAF callbacks tolerated in the watch window: a one-off measurement, not a loop (a loop is ~180). */
const RAF_ALLOWANCE = 10

/** Installed before any page script: counts rAF callbacks and DOM changes, and can fake a hidden tab. */
function instrument() {
  const counters = { raf: 0, mutations: 0, samples: [] }
  window.__motion = counters
  const raf = window.requestAnimationFrame.bind(window)
  window.requestAnimationFrame = (cb) =>
    raf((t) => {
      counters.raf += 1
      cb(t)
    })
  const describe = (node) => {
    const el = node.nodeType === 1 ? node : node.parentElement
    if (!el) return '?'
    const cls = typeof el.className === 'string' && el.className ? `.${el.className.trim().split(/\s+/).join('.')}` : ''
    return `${el.tagName.toLowerCase()}${el.id ? `#${el.id}` : ''}${cls}`.slice(0, 80)
  }
  new MutationObserver((records) => {
    counters.mutations += records.length
    if (counters.samples.length < 6) counters.samples.push(...records.slice(0, 2).map((r) => describe(r.target)))
  }).observe(document, { subtree: true, childList: true, attributes: true, characterData: true })

  window.__fakeHidden = () => {
    Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' })
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => true })
    document.dispatchEvent(new Event('visibilitychange'))
    window.dispatchEvent(new Event('blur'))
  }
}

/** Runs in the page: resets the counters, waits, and reports what moved. */
async function watch(ms) {
  const c = window.__motion
  c.raf = 0
  c.mutations = 0
  c.samples = []
  await new Promise((resolve) => setTimeout(resolve, ms))
  const vh = window.innerHeight
  const looping = document
    .getAnimations()
    .filter((a) => a.playState === 'running' && a.effect?.getTiming().iterations === Infinity)
  const describe = (a) => {
    const el = a.effect?.target
    if (!el) return '?'
    const cls = typeof el.className === 'string' && el.className ? `.${el.className.trim().split(/\s+/)[0]}` : ''
    return `${el.tagName.toLowerCase()}${cls} (${a.animationName ?? 'animation'})`
  }
  const offscreen = looping.filter((a) => {
    const el = a.effect?.target
    if (!el) return false
    const r = el.getBoundingClientRect()
    return r.bottom < 0 || r.top > vh
  })
  return {
    raf: c.raf,
    mutations: c.mutations,
    samples: [...new Set(c.samples)],
    looping: [...new Set(looping.map(describe))],
    offscreen: [...new Set(offscreen.map(describe))],
  }
}

const browser = await chromium.launch({ channel: 'chrome' })
const secret = process.env.VERCEL_AUTOMATION_BYPASS_SECRET
const failures = []
let checked = 0

async function open(reducedMotion) {
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    reducedMotion,
    extraHTTPHeaders: secret ? { 'x-vercel-protection-bypass': secret } : {},
  })
  await context.addInitScript(() => window.localStorage.setItem('orbs.analytics-consent.v1', 'denied'))
  await context.addInitScript(instrument)
  return context
}

const reduced = await open('reduce')
const full = await open('no-preference')
const list = (items) => items.slice(0, 5).join(', ')

for (const p of PAGES) {
  for (const prefix of LOCALES) {
    const url = `${BASE}/${prefix}${p ? `${p}/` : ''}`
    checked += 1
    const problems = []
    try {
      // reduced: settled, then still
      const a = await reduced.newPage()
      const ra = await a.goto(url, { waitUntil: 'load', timeout: 45_000 })
      if (ra?.status() !== 200) throw new Error(`HTTP ${ra?.status()}`)
      await a.waitForTimeout(SETTLE_MS)
      const r = await a.evaluate(watch, WATCH_MS)
      if (r.looping.length) problems.push(`reduced: looping CSS animation: ${list(r.looping)}`)
      if (r.raf > RAF_ALLOWANCE) problems.push(`reduced: ${r.raf} rAF callbacks in ${WATCH_MS}ms`)
      if (r.mutations > MUTATION_ALLOWANCE)
        problems.push(`reduced: ${r.mutations} DOM changes in ${WATCH_MS}ms: ${list(r.samples)}`)
      await a.close()

      // offscreen, then hidden, in one page with motion allowed
      const b = await full.newPage()
      const rb = await b.goto(url, { waitUntil: 'load', timeout: 45_000 })
      if (rb?.status() !== 200) throw new Error(`HTTP ${rb?.status()}`)
      await b.waitForTimeout(SETTLE_MS)
      const o = await b.evaluate(watch, WATCH_MS)
      if (o.offscreen.length) problems.push(`offscreen: looping CSS animation out of view: ${list(o.offscreen)}`)
      await b.evaluate(() => window.__fakeHidden())
      await b.waitForTimeout(300)
      const h = await b.evaluate(watch, WATCH_MS)
      if (h.mutations > MUTATION_ALLOWANCE)
        problems.push(`hidden: ${h.mutations} DOM changes in ${WATCH_MS}ms: ${list(h.samples)}`)
      await b.close()
    } catch (error) {
      problems.push(error instanceof Error ? error.message.split('\n')[0] : String(error))
    }
    process.stderr.write(`${problems.length ? 'FAIL' : 'ok  '} ${url}\n`)
    if (problems.length) failures.push(`${url}\n    ${problems.join('\n    ')}`)
  }
}

await browser.close()

if (failures.length) {
  console.error(`check:motion: ${failures.length} of ${checked} pages failed\n\n${failures.join('\n')}`)
  process.exit(1)
}
console.log(`check:motion: ${checked} pages clean (${BASE})`)
