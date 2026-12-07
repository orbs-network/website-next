/**
 * The hero's candle chart (SPEC RB-05), shared by the server render and the
 * client engine so the first paint and the first animated frame are the same
 * picture. Pure: numbers in, SVG markup out. The markup is built from numbers
 * only, never from copy, so it is safe to set as `innerHTML`.
 *
 * Geometry and data are the reference's (`index.html` `data-c`, `site.js`).
 */

/** Open, high, low, close, volume. */
export type Candle = [number, number, number, number, number]

export const CANDLES: readonly Candle[] = [
  [61609.9, 61630.6, 61495.5, 61550.2, 0.631],
  [61550.2, 61598.8, 61531.9, 61568.8, 0.634],
  [61568.8, 61639.9, 61471.2, 61510.0, 0.318],
  [61510.0, 61668.1, 61431.3, 61637.2, 0.281],
  [61637.2, 62010.8, 61594.0, 61994.9, 0.589],
  [61994.9, 62062.1, 61938.4, 61944.7, 0.295],
  [61944.7, 62087.8, 61884.4, 62049.8, 0.58],
  [62049.8, 62184.4, 61994.1, 62147.8, 0.73],
  [62147.8, 62148.0, 62017.9, 62060.7, 0.998],
  [62060.7, 62166.0, 62011.4, 62014.2, 0.781],
  [62014.2, 62050.7, 61907.5, 61912.6, 0.825],
  [61912.6, 61998.9, 61820.9, 61883.3, 0.54],
  [61883.3, 62047.0, 61845.5, 62019.2, 0.933],
  [62019.2, 62170.6, 61920.5, 61949.4, 0.548],
  [61949.4, 62207.7, 61941.7, 62173.4, 0.505],
  [62173.4, 62243.8, 62049.4, 62172.6, 0.819],
  [62172.6, 62346.5, 62157.0, 62318.6, 0.848],
  [62318.6, 62457.4, 62255.3, 62426.5, 0.586],
  [62426.5, 62659.6, 62372.8, 62576.5, 0.337],
  [62576.5, 62810.8, 62558.3, 62777.4, 0.724],
  [62777.4, 63075.5, 62739.2, 63057.5, 0.653],
  [63057.5, 63443.1, 62990.9, 63358.1, 1.17],
  [63358.1, 63808.4, 63348.3, 63710.8, 1.327],
  [63710.8, 63900.5, 63670.2, 63878.5, 0.488],
  [63878.5, 64035.3, 63875.3, 63996.3, 0.529],
  [63996.3, 64273.4, 63956.0, 64140.3, 0.613],
  [64140.3, 64190.2, 63925.3, 63938.3, 1.49],
  [63938.3, 64008.6, 63900.4, 63991.4, 0.392],
  [63991.4, 64121.7, 63924.7, 63969.1, 0.912],
  [63969.1, 64264.2, 63934.2, 64218.4, 0.525],
]

/** The order the sample fills at, its size, and the price the walk oscillates around. */
export const ENTRY = 63904.1
export const QTY = 0.15
export const ANCHOR = 64218.4

const W = 400
const T = 10
const B = 176
const VT = 190
const VB = 238
const H = 240

/** Prices in the hero are always written the reference's way, whatever the page language. */
export function fmt(n: number, dp: number): string {
  return n.toLocaleString('en-US', { minimumFractionDigits: dp, maximumFractionDigits: dp })
}

export function ease(t: number): number {
  return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2
}

/** Low and high of a run of candles, padded by 8% so wicks never touch the edge. */
export function priceRange(candles: readonly Candle[]): [number, number] {
  let mn = Infinity
  let mx = -Infinity
  for (const k of candles) {
    mn = Math.min(mn, k[2])
    mx = Math.max(mx, k[1])
  }
  const pad = (mx - mn) * 0.08
  return [mn - pad, mx + pad]
}

/** The first round step that gives at most ~4 grid lines over the range. */
export function tickStep(mn: number, mx: number): number {
  for (const s of [50, 100, 200, 250, 500, 1e3, 2e3]) if ((mx - mn) / s <= 4.2) return s
  return 2e3
}

export function maxVolume(candles: readonly Candle[]): number {
  return candles.reduce((m, k) => Math.max(m, k[4]), 0)
}

export interface ChartFrame {
  candles: readonly Candle[]
  /** The visible price range (eased toward its target while animating). */
  min: number
  max: number
  step: number
  maxVol: number
  /** 1 while a new candle slides in from the right, else 0. */
  extra: number
  /** Progress of that slide, 0 to 1. */
  slide: number
}

export interface ChartMarkup {
  svg: string
  axis: string
  /** `top` of the last-price tag, as a percentage string. */
  tagTop: string
}

export function renderChart(f: ChartFrame): ChartMarkup {
  const n = f.candles.length - f.extra
  const slot = W / n
  const bw = slot * 0.56
  const y = (p: number) => T + ((f.max - p) / (f.max - f.min)) * (B - T)
  const ticks: number[] = []
  for (let t = Math.ceil(f.min / f.step) * f.step; t <= f.max; t += f.step) ticks.push(t)

  let s = ''
  for (const t of ticks) s += `<path class="g" d="M0 ${y(t).toFixed(2)}H400"/>`
  f.candles.forEach((k, i) => {
    const cx = slot * (i - f.extra * ease(f.slide) + 0.5)
    if (cx < -slot || cx > W + slot) return
    const cl = k[3] >= k[0] ? 'u' : 'd'
    const yt = y(Math.max(k[0], k[3]))
    const h = Math.max(1.2, Math.abs(y(k[0]) - y(k[3])))
    const vh = Math.min(1, k[4] / f.maxVol) * (VB - VT)
    const x = (cx - bw / 2).toFixed(2)
    s += `<path class="w ${cl}" d="M${cx.toFixed(2)} ${y(k[1]).toFixed(2)}V${y(k[2]).toFixed(2)}"/>`
    s += `<rect class="${cl}" x="${x}" y="${yt.toFixed(2)}" width="${bw.toFixed(2)}" height="${h.toFixed(2)}"/>`
    s += `<rect class="v ${cl}" x="${x}" y="${(VB - vh).toFixed(2)}" width="${bw.toFixed(2)}" height="${vh.toFixed(2)}"/>`
  })
  const ly = y(f.candles[f.candles.length - 1][3])
  s += `<path class="lp" d="M0 ${ly.toFixed(2)}H400"/>`

  const axis = ticks
    .filter((t) => Math.abs(y(t) - ly) > 13)
    .map((t) => `<span style="top:${((y(t) / H) * 100).toFixed(2)}%">${fmt(t, 1)}</span>`)
    .join('')
  return { svg: s, axis, tagTop: `${((ly / H) * 100).toFixed(2)}%` }
}

/** The chart as the page first paints it, before (or without) the engine. */
export function initialChart(): ChartMarkup {
  const [min, max] = priceRange(CANDLES)
  return renderChart({
    candles: CANDLES,
    min,
    max,
    step: tickStep(min, max),
    maxVol: maxVolume(CANDLES),
    extra: 0,
    slide: 0,
  })
}
