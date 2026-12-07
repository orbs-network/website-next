/**
 * The dPERPS hero's candle chart (SPEC RB-06), shared by the server render and
 * the client engine so the still frame and the first animated frame are the
 * same picture. Pure: numbers in, markup out. Everything it returns is built
 * from numbers, never from copy, so it is safe to set as `innerHTML`.
 *
 * A port of the reference's `draw()` (`assets/perpshero.js`): same viewBox,
 * same bands, same grid and axis rules.
 */

import type { Candle } from './perps-hero-data'

const VW = 586
const VH = 300
/** Price band, top and bottom. */
const PT = 26
const PB = 206
/** Volume band, top and bottom. */
const VT = 222
const VB = 292

/** Prices in the hero are written the reference's way, whatever the page language. */
export function fmt(v: number, d: number): string {
  return v.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d })
}

export function sgn(v: number, d: number): string {
  return (v >= 0 ? '+' : '-') + fmt(Math.abs(v), d)
}

/** Low and high of the candles, padded by 10%. */
export function targetRange(candles: readonly Candle[]): [number, number] {
  let lo = Infinity
  let hi = -Infinity
  for (const c of candles) {
    if (c[2] < lo) lo = c[2]
    if (c[1] > hi) hi = c[1]
  }
  const pad = (hi - lo) * 0.1
  return [lo - pad, hi + pad]
}

/** The first round step of at least a quarter of the range. */
export function axisStep(lo: number, hi: number): number {
  const raw = (hi - lo) / 4
  const mag = Math.pow(10, Math.floor(Math.log10(raw)))
  for (const m of [1, 2, 2.5, 5, 10]) if (m * mag >= raw) return m * mag
  return mag * 10
}

export interface PerpsChart {
  /** The candles, volume bars, grid and last-price line: the `.ppx-svg` contents. */
  svg: string
  /** Price labels, volume scale and the last-price tag: the `.ax` contents. */
  axis: string
  /** Pair, timeframe and OHLC of the last candle: the `.leg` contents. */
  legend: string
  /** `u` or `d`: the last candle's direction, which colours the volume figure. */
  dir: 'u' | 'd'
  /** The last candle's volume, as the "Volume" label shows it. */
  volume: string
}

/** Draws the candles over the price range `[lo, hi]` (eased toward `targetRange` while animating). */
export function drawChart(candles: readonly Candle[], lo: number, hi: number): PerpsChart {
  const vm = candles.reduce((m, c) => Math.max(m, c[4]), 0)
  const y = (v: number) => PT + ((hi - v) / (hi - lo)) * (PB - PT)
  const n = candles.length
  const st = VW / (n + 4)
  const bw = Math.max(1.5, st * 0.62)

  const g: string[] = []
  for (let k = 1; k < 5; k++) g.push(`<path class="gl" d="M0 ${(PT + ((PB - PT) * k) / 5).toFixed(1)}H${VW}"/>`)
  g.push(`<path class="gl" d="M0 ${VT - 6}H${VW}"/>`)
  candles.forEach((c, i) => {
    const x = st * (i + 0.5)
    const cl = c[3] >= c[0] ? 'u' : 'd'
    const yt = y(Math.max(c[0], c[3]))
    const yb = y(Math.min(c[0], c[3]))
    const vh = (c[4] / vm) * 58
    const left = (x - bw / 2).toFixed(1)
    g.push(
      `<g class="${cl}"><path d="M${x.toFixed(1)} ${y(c[1]).toFixed(1)}V${y(c[2]).toFixed(1)}"/>` +
        `<rect x="${left}" y="${yt.toFixed(1)}" width="${bw.toFixed(1)}" height="${Math.max(1, yb - yt).toFixed(1)}"/>` +
        `<rect class="v" x="${left}" y="${(VB - vh).toFixed(1)}" width="${bw.toFixed(1)}" height="${vh.toFixed(1)}"/></g>`
    )
  })
  const L = candles[n - 1]
  const ly = y(L[3])
  const dir = L[3] >= L[0] ? 'u' : 'd'
  g.push(`<path class="lp ${dir}" d="M0 ${ly.toFixed(1)}H${VW}"/>`)

  const stp = axisStep(lo, hi)
  const pct = (v: number) => `${((v / VH) * 100).toFixed(2)}%`
  const h: string[] = []
  for (let v = Math.ceil(lo / stp) * stp; v < hi; v += stp) {
    const yy = y(v)
    if (yy > PT - 4 && yy < PB + 2 && Math.abs(yy - ly) > 11) h.push(`<span style="top:${pct(yy)}">${fmt(v, 1)}</span>`)
  }
  h.push(
    `<span class="vv" style="top:${pct(VB - 58)}">${vm.toFixed(0)} K</span>` +
      `<span class="vv" style="top:${pct(VB - 29)}">${(vm / 2).toFixed(0)} K</span>`
  )
  h.push(`<b class="ppx-tag ${dir}" style="top:${pct(ly)}">${fmt(L[3], 1)}</b>`)

  const i = (v: string) => `<i class="${dir}">${v}</i>`
  const legend =
    `<span>BTC/USDT</span><span>1h</span><span class="o">O${i(fmt(L[0], 1))} H${i(fmt(L[1], 1))} ` +
    `L${i(fmt(L[2], 1))} C${i(fmt(L[3], 1))} ${i(sgn(L[3] - L[0], 1))}</span>`

  return { svg: g.join(''), axis: h.join(''), legend, dir, volume: `${L[4].toFixed(2)} K` }
}

/** The chart as the page first paints it, before (or without) the engine. */
export function initialChart(candles: readonly Candle[]): PerpsChart {
  const [lo, hi] = targetRange(candles)
  return drawChart(candles, lo, hi)
}
