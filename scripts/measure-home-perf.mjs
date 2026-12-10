#!/usr/bin/env node
/**
 * How much rendering the home page costs while nobody touches it, and how long
 * the header menu then takes to answer a pointer (RB-27).
 *
 *   npm run build && npm run start      # in one terminal
 *   node scripts/measure-home-perf.mjs  # in another
 *
 *   node scripts/measure-home-perf.mjs --base https://<preview>.vercel.app
 *   node scripts/measure-home-perf.mjs --runs 3 --channel chrome
 *
 * For each view (the hero; "Why Orbs" scrolled into view) it reports:
 *
 * - `render`: main-thread milliseconds over a 3s idle trace spent on style,
 *   layout, paint, layerize and script (`UpdateLayoutTree`, `Layout`,
 *   `PrePaint`, `Paint`, `Layerize`, `FunctionCall`). An animation the
 *   compositor cannot run alone (box-shadow, colour, stroke, SVG rebuilt from
 *   script) costs a main-thread frame every vsync while it is on screen.
 * - `menu p50`: median presentation delay of `pointerover` on the header's menu
 *   buttons, the time from the handler finishing to the next frame showing. On
 *   a page whose frames are cheap it is a few ms; this is what reads as
 *   "sluggish" when it is not.
 *
 * Both are taken in the steady state: after the hero's first brand switch
 * (about 6s in), which repaints the blurred halo and makes every later frame
 * dearer, and with the pointer sweeping the menu across one whole 6.4s story
 * cycle of the hero, so no single beat of it decides the median.
 *
 * Compare two builds, not absolute numbers: a host without a GPU composites in
 * software, which inflates `menu p50` most of all (every large layer costs it
 * a draw). `render` is the figure that carries over to real hardware.
 */

import { chromium } from 'playwright'

function arg(name, fallback) {
  const i = process.argv.indexOf(`--${name}`)
  return i === -1 ? fallback : process.argv[i + 1]
}

const BASE = arg('base', 'http://localhost:3000').replace(/\/$/, '')
const RUNS = Number(arg('runs', '2'))
const CHANNEL = arg('channel', 'chrome')
const SETTLE_MS = 7500
const TRACE_MS = 3000
/** One hover per button per round; 12 rounds of 3 at ~180ms cover the hero's 6.4s cycle. */
const ROUNDS = 12
const RENDER_EVENTS = ['UpdateLayoutTree', 'Layout', 'PrePaint', 'Paint', 'Layerize', 'FunctionCall']

const VIEWS = {
  hero: async () => {},
  why: async (page) => {
    await page.evaluate(() => document.querySelector('section.why-orbs')?.scrollIntoView({ block: 'center' }))
  },
}

/** Main-thread time per render event over an idle trace. */
async function idleRender(page) {
  const cdp = await page.context().newCDPSession(page)
  const events = []
  cdp.on('Tracing.dataCollected', (d) => events.push(...d.value))
  const done = new Promise((resolve) => cdp.once('Tracing.tracingComplete', resolve))
  await cdp.send('Tracing.start', { categories: 'devtools.timeline', transferMode: 'ReportEvents' })
  await page.waitForTimeout(TRACE_MS)
  await cdp.send('Tracing.end')
  await done
  await cdp.detach()
  const main = events.find((e) => e.name === 'thread_name' && e.args.name === 'CrRendererMain')
  const totals = Object.fromEntries(RENDER_EVENTS.map((n) => [n, 0]))
  for (const e of events) {
    if (e.ph === 'X' && main && e.pid === main.pid && e.tid === main.tid && e.name in totals)
      totals[e.name] += e.dur / 1000
  }
  return totals
}

/**
 * `pointerover` timings while the pointer crosses the menu buttons: the
 * presentation delay, and the whole event (input delay + handlers +
 * presentation), which is where a busy main thread shows.
 */
async function menuDelays(page) {
  await page.evaluate(() => {
    window.__pres = []
    window.__whole = []
    new PerformanceObserver((list) =>
      list.getEntries().forEach((e) => {
        if (e.name !== 'pointerover') return
        window.__pres.push(e.startTime + e.duration - e.processingEnd)
        window.__whole.push(e.duration)
      })
    ).observe({ type: 'event', durationThreshold: 16 })
  })
  const buttons = page.locator('header nav button[aria-expanded]')
  const n = Math.min(await buttons.count(), 3)
  for (let round = 0; round < ROUNDS; round++) {
    for (let i = 0; i < n; i++) {
      await buttons.nth(i).hover()
      await page.waitForTimeout(110)
    }
  }
  await page.waitForTimeout(300)
  // Entries under 16ms are not reported: count them as 0 so the median is honest.
  const { pres, whole } = await page.evaluate(() => ({ pres: window.__pres, whole: window.__whole }))
  return { pres, whole, hovers: n * ROUNDS }
}

const median = (values) => {
  const s = [...values].sort((a, b) => a - b)
  return s.length ? s[Math.floor(s.length / 2)] : 0
}

const browser = await chromium.launch({ channel: CHANNEL })
console.log(`${BASE}/  (${RUNS} runs per view, ${TRACE_MS / 1000}s idle trace, 1440x900)`)
for (const [name, enter] of Object.entries(VIEWS)) {
  const sums = Object.fromEntries(RENDER_EVENTS.map((n) => [n, 0]))
  const delays = []
  const wholes = []
  for (let run = 0; run < RUNS; run++) {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
    await page.goto(`${BASE}/`, { waitUntil: 'networkidle' })
    await enter(page)
    await page.waitForTimeout(SETTLE_MS)
    const totals = await idleRender(page)
    for (const k of RENDER_EVENTS) sums[k] += totals[k] / RUNS
    const { pres, whole, hovers } = await menuDelays(page)
    const pad = (values) => [...values, ...Array(Math.max(0, hovers - values.length)).fill(0)]
    delays.push(...pad(pres))
    wholes.push(...pad(whole))
    await page.close()
  }
  const total = Object.values(sums).reduce((a, b) => a + b, 0)
  const parts = RENDER_EVENTS.map((k) => `${k} ${sums[k].toFixed(0)}`).join(', ')
  console.log(
    `${name.padEnd(5)} render ${total.toFixed(0).padStart(4)} ms/3s   menu p50 ${median(delays).toFixed(0).padStart(3)} ms` +
      ` (whole event ${median(wholes).toFixed(0)} ms)   (${parts})`
  )
}
await browser.close()
