import { drawChart, fmt, sgn, targetRange } from './perps-chart'
import { CANDLES, type Candle } from './perps-hero-data'

/** A catalog string and its language, when that differs from the page's (#103). */
export type Text = { text: string; lang?: string }

/** The words the engine writes into the screen as it runs. */
export interface PerpsHeroText {
  /** The order type, which is also the close button on a new position row. */
  market: Text
  buyLong: Text
  sellShort: Text
  long: Text
  short: Text
  /** The liquidation price while the order size is zero. */
  notAvailable: Text
  orderFilled: Text
  /** "{side} BTC 20x, {size} BTC at {price}", placeholders left in. */
  orderFilledDetail: Text
  positionClosed: Text
  /** "{market} {side} {lev}x, PnL {pnl} USDC", placeholders left in. */
  positionClosedDetail: Text
}

type Side = 'long' | 'short'

interface Position {
  m: string
  side: Side
  lev: number
  size: number
  entry: number
  el: HTMLElement
}

const fill = (template: string, values: Record<string, string | number>) =>
  template.replace(/\{(\w+)\}/g, (m, k: string) => (k in values ? String(values[k]) : m))

const rnd = (a: number, b: number) => a + Math.random() * (b - a)

/** An element with text content and its language: catalog text never goes through `innerHTML`. */
function textEl(tag: string, t: Text, className?: string) {
  const el = document.createElement(tag)
  if (className) el.className = className
  if (t.lang) el.lang = t.lang
  el.textContent = t.text
  return el
}

function setText(el: HTMLElement, t: Text) {
  el.textContent = t.text
  if (t.lang) el.lang = t.lang
  else el.removeAttribute('lang')
}

/**
 * The dPERPS hero's exchange animation (SPEC RB-06), a port of the reference's
 * `assets/perpshero.js`. Every 200ms a frame advances a 32-frame story: the
 * brand changes, the order slider glides, Buy / Long is pressed and the order
 * fills, opening a position (and, past three, closing the oldest). Every other
 * frame the price ticks, moving the chart, stats, book and positions; every
 * twentieth tick starts a new candle. Trades print on about half the frames.
 *
 * Imperative on purpose, as on the home: it rewrites dozens of text nodes five
 * times a second, which is not something to route through React state.
 * `PerpsHero` renders the still frame and hands the element here.
 *
 * Plays only while on screen and while the tab is visible. Not started at all
 * under `prefers-reduced-motion`. Returns a cleanup that stops every timer,
 * frame and observer.
 */
export function startPerpsHeroEngine(root: HTMLElement, text: PerpsHeroText): () => void {
  const q = (s: string) => {
    const el = root.querySelector<HTMLElement>(s)
    if (!el) throw new Error(`dPERPS hero engine: missing ${s}`)
    return el
  }
  const qa = (s: string) => Array.from(root.querySelectorAll<HTMLElement>(s))

  const timers = new Set<ReturnType<typeof setTimeout>>()
  const frames = new Set<number>()
  const later = (fn: () => void, ms: number) => {
    const id = setTimeout(() => {
      timers.delete(id)
      fn()
    }, ms)
    timers.add(id)
  }
  const frame = (fn: (now: number) => void) => {
    const id = requestAnimationFrame((now) => {
      frames.delete(id)
      fn(now)
    })
    frames.add(id)
  }

  // Chart
  const svg = q('.ppx-svg')
  const ax = q('.ppx-chart .ax')
  const leg = q('.ppx-chart .leg')
  const vl = q('[data-vl]')
  const C: Candle[] = CANDLES.map((c) => [...c] as Candle)
  let [lo, hi] = targetRange(C)
  let P = C[C.length - 1][3]
  const ANCHOR = P
  const O24 = P - 751.2
  let T = 0

  function draw() {
    const [tlo, thi] = targetRange(C)
    lo += (tlo - lo) * 0.3
    hi += (thi - hi) * 0.3
    const chart = drawChart(C, lo, hi)
    svg.innerHTML = chart.svg
    ax.innerHTML = chart.axis
    leg.innerHTML = chart.legend
    vl.className = chart.dir
    vl.textContent = chart.volume
  }

  // Stats
  const mark = q('[data-mark]')
  const idx = q('[data-index]')
  const chg = q('[data-chg]')
  const volEl = q('[data-vol]')
  const oiEl = q('[data-oi]')
  const spEl = q('[data-sp]')
  const cd = q('[data-cd]')
  const clock = q('[data-clock]')
  let VOL = 1284503912.6
  let OI = 412380116
  let CD = 3 * 3600 + 29 * 60 + 56
  let prevP = P

  function flash(el: HTMLElement, up: boolean) {
    el.classList.remove('fu', 'fd')
    void el.offsetWidth
    el.classList.add(up ? 'fu' : 'fd')
    later(() => el.classList.remove('fu', 'fd'), 380)
  }

  function stats() {
    mark.textContent = fmt(P, 1)
    if (P !== prevP) flash(mark, P > prevP)
    idx.textContent = fmt(P - 2.4 + rnd(-0.6, 0.6), 1)
    const d = P - O24
    chg.textContent = `${sgn(d, 1)} / ${sgn((d / O24) * 100, 2)}%`
    chg.className = d >= 0 ? 'up' : 'dn'
    OI += rnd(-9e3, 11e3)
    oiEl.textContent = `$${fmt(OI, 0)}`
    spEl.textContent = `${((0.1 / P) * 100).toFixed(4)}%`
    prevP = P
  }

  // Order book: asks are listed high to low, so walk them from the spread outward.
  const asks = qa('.ppx-book .asks .r').reverse()
  const bids = qa('.ppx-book .bids .r')
  const NL = Math.min(asks.length, bids.length)
  const size = () => {
    const r = Math.random()
    if (r < 0.5) return (1 + Math.floor(Math.random() * 9)) / 1e3
    if (r < 0.86) return Math.max(4e-3, Math.round(Math.random() * 600) / 1e3)
    return Math.round((1 + Math.random() * 5) * 1e3) / 1e3
  }
  const cell = (r: HTMLElement, i: number) => r.children[i] as HTMLElement
  const SA = asks.map((r) => parseFloat(cell(r, 1).textContent ?? '0'))
  const SB = bids.map((r) => parseFloat(cell(r, 1).textContent ?? '0'))
  let lastBB = Math.floor(P * 10) / 10

  function setRow(r: HTMLElement, p: number, s: number, t: number, M: number, flashRow: boolean) {
    cell(r, 0).textContent = fmt(p, 1)
    cell(r, 1).textContent = s.toFixed(3)
    cell(r, 2).textContent = t.toFixed(3)
    r.style.setProperty('--d', Math.sqrt(t / M).toFixed(3))
    if (flashRow) {
      r.classList.remove('fl')
      void r.offsetWidth
      r.classList.add('fl')
    }
  }

  function book() {
    const bb = Math.floor(P * 10) / 10
    const sh = Math.round((bb - lastBB) * 10)
    for (let k = 0; k < Math.min(sh, NL); k++) {
      SB.unshift(SA.shift() || size())
      SB.pop()
      SA.push(size())
    }
    for (let k = 0; k < Math.min(-sh, NL); k++) {
      SA.unshift(SB.shift() || size())
      SA.pop()
      SB.push(size())
    }
    lastBB = bb
    const flashed = new Set<string>()
    const n = 2 + Math.floor(Math.random() * 4)
    for (let k = 0; k < n; k++) {
      const ask = Math.random() < 0.5
      const j = Math.floor(Math.pow(Math.random(), 1.6) * NL)
      if (ask) SA[j] = size()
      else SB[j] = size()
      flashed.add((ask ? 'a' : 'b') + j)
    }
    let ta = 0
    let tb = 0
    const TA: number[] = []
    const TB: number[] = []
    for (let i = 0; i < NL; i++) {
      ta += SA[i]
      TA.push(ta)
      tb += SB[i]
      TB.push(tb)
    }
    const M = Math.max(ta, tb)
    for (let i = 0; i < NL; i++) {
      setRow(asks[i], bb + 0.1 * (i + 1), SA[i], TA[i], M, flashed.has('a' + i))
      setRow(bids[i], bb - 0.1 * i, SB[i], TB[i], M, flashed.has('b' + i))
    }
  }

  // Trade tape
  const tl = q('[data-trades]')
  const utc = () => new Date().toISOString().slice(11, 19)

  function trade(side: 'a' | 'b', price: number, s: number, mine: boolean) {
    const d = document.createElement('div')
    d.className = `r ${side} in fl${mine ? ' mine' : ''}`
    d.innerHTML = `<span>${fmt(price, 1)}</span><span>${s.toFixed(3)}</span><span>${utc()}</span>`
    tl.insertBefore(d, tl.firstChild)
    while (tl.children.length > 12) tl.lastElementChild?.remove()
    VOL += price * s
    volEl.textContent = `$${fmt(VOL, 0)}`
  }

  // Positions and account
  const rowsEl = q('[data-rows]')
  const pc = q('[data-pc]')
  const mb = q('[data-mb]')
  const mm = q('[data-mm]')
  const upl = q('[data-upl]')
  const mrt = q('[data-mrt]')
  const cur = q('[data-cur]')
  const POS: Position[] = [
    { m: 'BTC-USDT', side: 'long', lev: 20, size: 0.15, entry: 64108.6, el: rowsEl.children[0] as HTMLElement },
    { m: 'ETH-USDT', side: 'short', lev: 10, size: 1.2, entry: 3428.4, el: rowsEl.children[1] as HTMLElement },
  ]
  let PE = 3412.6
  const WAL = 2418.6
  const markOf = (p: Position) => (p.m === 'BTC-USDT' ? P : PE)
  const pnl = (p: Position) => (markOf(p) - p.entry) * p.size * (p.side === 'long' ? 1 : -1)

  function positions() {
    let up = 0
    let maint = 0
    for (const p of POS) {
      const mk = markOf(p)
      const pl = pnl(p)
      const roe = (pl / ((p.entry * p.size) / p.lev)) * 100
      up += pl
      maint += mk * p.size * 4e-3
      const mkEl = p.el.querySelector('[data-mk]')
      if (mkEl) mkEl.textContent = fmt(mk, 1)
      const plEl = p.el.querySelector('[data-pl]')
      if (plEl) {
        plEl.className = pl >= 0 ? 'up' : 'dn'
        plEl.innerHTML = `${sgn(pl, 2)} USDC <em>(${sgn(roe, 2)}%)</em>`
      }
    }
    const bal = WAL + up
    mb.textContent = `$${fmt(bal, 2)}`
    mm.textContent = `$${fmt(maint, 2)}`
    upl.textContent = `${up >= 0 ? '+$' : '-$'}${fmt(Math.abs(up), 2)}`
    upl.className = up >= 0 ? 'up' : 'dn'
    mrt.textContent = `${((maint / bal) * 100).toFixed(2)}%`
    const net = POS.reduce((n, p) => (p.m === 'BTC-USDT' ? n + (p.side === 'long' ? p.size : -p.size) : n), 0)
    cur.textContent = `${net.toFixed(3)} BTC`
    pc.textContent = String(POS.length)
  }

  /** A new position row. Numbers go in as markup; the close button's word is a text node. */
  function positionRow(p: Position) {
    const long = p.side === 'long'
    const liq = long ? p.entry * (1 - 0.9 / p.lev) : p.entry * (1 + 0.9 / p.lev)
    const tp = long ? p.entry * 1.02 : p.entry * 0.98
    const sl = long ? p.entry * 0.985 : p.entry * 1.015
    const sc = long ? 'up' : 'dn'
    p.el.innerHTML =
      `<span class="m"><b>${p.m}</b><i class="${sc}">${p.lev}x</i></span>` +
      `<span class="${sc}">${p.size.toFixed(3)} ${p.m.split('-')[0]}</span><span>${fmt(p.entry, 1)}</span>` +
      `<span data-mk></span><span>${fmt(liq, 1)}</span><span data-pl></span>` +
      `<span class="tpsl">${fmt(tp, 0)} / ${fmt(sl, 0)}</span>`
    const close = document.createElement('span')
    close.appendChild(textEl('u', text.market))
    p.el.appendChild(close)
  }

  // Toasts
  const tw = q('[data-toasts]')
  function toast(cls: string, title: Text, sub: Text) {
    const t = document.createElement('div')
    t.className = `ppx-toast ${cls}`.trim()
    const body = document.createElement('div')
    body.append(textEl('b', title), textEl('span', sub))
    t.appendChild(body)
    tw.appendChild(t)
    frame(() => frame(() => t.classList.add('on')))
    later(() => {
      t.classList.remove('on')
      later(() => t.remove(), 400)
    }, 3400)
    while (tw.children.length > 3) tw.firstElementChild?.remove()
  }

  // Order panel
  const sideEl = q('[data-side]')
  const buy = q('[data-buy]')
  const trk = q('.ppx-ord .tr')
  const pctEl = q('[data-pct]')
  const sizeEl = q('[data-size]')
  const liqEl = q('[data-liq]')
  const valEl = q('[data-val]')
  const mrEl = q('[data-mr]')
  const tpEl = q('[data-tp]')
  const slEl = q('[data-sl]')
  let PCT = 25
  let SIDE: Side = 'long'
  let B = 0
  let cyc = 0

  function orderVals(pc2: number) {
    const s = Math.round(((WAL * 20 * pc2) / 100 / P) * 1e3) / 1e3
    const v = s * P
    const long = SIDE === 'long'
    trk.style.setProperty('--p', `${pc2}%`)
    pctEl.textContent = `${Math.round(pc2)}%`
    sizeEl.textContent = s.toFixed(3)
    valEl.textContent = `${fmt(v, 1)} USDC`
    mrEl.textContent = `${fmt(v / 20, 2)} USDC`
    if (s) {
      liqEl.textContent = fmt(long ? P * (1 - 0.9 / 20) : P * (1 + 0.9 / 20), 1)
      liqEl.removeAttribute('lang')
    } else {
      setText(liqEl, text.notAvailable)
    }
    tpEl.textContent = fmt(long ? P * 1.02 : P * 0.98, 0)
    slEl.textContent = fmt(long ? P * 0.985 : P * 1.015, 0)
    return s
  }

  function glide(to: number, ms: number) {
    const from = PCT
    const t0 = performance.now()
    const step = (now: number) => {
      const k = Math.min(1, (now - t0) / ms)
      const e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2
      PCT = from + (to - from) * e
      orderVals(PCT)
      if (k < 1) frame(step)
    }
    step(t0)
  }

  const sideWord = (side: Side) => (side === 'long' ? text.long : text.short)

  function fillOrder() {
    const s = orderVals(PCT)
    const price = Math.round((SIDE === 'long' ? P + 0.1 : P) * 10) / 10
    const p: Position = { m: 'BTC-USDT', side: SIDE, lev: 20, size: s, entry: price, el: document.createElement('div') }
    p.el.className = 'pr new'
    positionRow(p)
    rowsEl.insertBefore(p.el, rowsEl.firstChild)
    POS.unshift(p)
    later(() => p.el.classList.remove('new'), 60)
    if (POS.length > 3) {
      const old = POS.pop() as Position
      const pl = pnl(old)
      old.el.classList.add('out')
      later(() => old.el.remove(), 520)
      later(() => {
        const side = sideWord(old.side)
        toast(pl >= 0 ? '' : 'dn', text.positionClosed, {
          text: fill(text.positionClosedDetail.text, { market: old.m, side: side.text, lev: old.lev, pnl: sgn(pl, 2) }),
          lang: text.positionClosedDetail.lang,
        })
      }, 900)
    }
    toast('ac', text.orderFilled, {
      text: fill(text.orderFilledDetail.text, { side: sideWord(SIDE).text, size: s.toFixed(3), price: fmt(price, 1) }),
      lang: text.orderFilledDetail.lang,
    })
    trade(SIDE === 'long' ? 'b' : 'a', price, s, true)
    positions()
  }

  function story(f: number) {
    if (f === 0) {
      B = (B + 1) % 4
      root.setAttribute('data-b', String(B))
      cyc++
      SIDE = cyc % 2 ? 'short' : 'long'
      sideEl.setAttribute('data-side', SIDE)
      setText(buy, SIDE === 'long' ? text.buyLong : text.sellShort)
    }
    if (f === 5) glide([25, 50, 75, 40][cyc % 4], 900)
    if (f === 12) {
      buy.classList.add('press')
      later(() => buy.classList.remove('press'), 220)
    }
    if (f === 14) fillOrder()
    if (f === 24) glide(0, 700)
  }

  function tick() {
    T++
    const target = ANCHOR + 70 * Math.sin(T / 45) + 25 * Math.sin(T / 9)
    P = Math.round((P + (target - P) * 0.06 + rnd(-7, 7)) * 10) / 10
    PE = Math.round((PE + rnd(-0.45, 0.45) + (3412.6 - PE) * 0.03) * 10) / 10
    const L = C[C.length - 1]
    if (T % 20 === 0) {
      C.push([L[3], Math.max(L[3], P), Math.min(L[3], P), P, rnd(0.3, 0.8)])
      C.shift()
    } else {
      L[3] = P
      if (P > L[1]) L[1] = P
      if (P < L[2]) L[2] = P
      L[4] = Math.round((L[4] + rnd(0.01, 0.09)) * 100) / 100
    }
    draw()
    stats()
    book()
    positions()
  }

  function sec() {
    CD = CD > 0 ? CD - 1 : 8 * 3600 - 1
    const two = (n: number) => String(n).padStart(2, '0')
    cd.textContent = `${two(Math.floor(CD / 3600))}:${two(Math.floor(CD / 60) % 60)}:${two(CD % 60)}`
    clock.textContent = `${utc()} UTC`
  }

  let visible = true
  const io = 'IntersectionObserver' in window ? new IntersectionObserver((e) => (visible = e[0].isIntersecting)) : null
  io?.observe(root)

  let F = 0
  sec()
  const interval = setInterval(() => {
    if (!visible || document.hidden) return
    F++
    if (F % 2 === 0) tick()
    if (Math.random() < 0.5) {
      const up = Math.random() < 0.5 + (P - prevP) * 0.05
      const nudge = Math.random() < 0.3 ? (up ? 0.1 : -0.1) : 0
      trade(
        up ? 'b' : 'a',
        Math.round((P + (up ? 0.1 : 0) + nudge) * 10) / 10,
        size() * (Math.random() < 0.7 ? 1 : 0.3),
        false
      )
    }
    if (F % 5 === 0) sec()
    story(F % 32)
  }, 200)

  return () => {
    clearInterval(interval)
    io?.disconnect()
    timers.forEach(clearTimeout)
    timers.clear()
    frames.forEach(cancelAnimationFrame)
    frames.clear()
  }
}
