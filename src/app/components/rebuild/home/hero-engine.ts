import {
  ANCHOR,
  CANDLES,
  ENTRY,
  QTY,
  ease,
  fmt,
  maxVolume,
  priceRange,
  renderChart,
  tickStep,
  type Candle,
  type ChartMarkup,
} from './hero-chart'

/**
 * The chart redraws at most this often while it moves. The reference redraws
 * every display frame; a candle easing over 1.4s reads the same at 30fps, and
 * each redraw is a main-thread frame the header menu then waits behind
 * (RB-27).
 */
export const CHART_FRAME_MS = 1000 / 30

/**
 * The eased price range counts as settled once what is left would move the
 * chart by less than this share of its range: about a quarter of a pixel at
 * the widest layout. The reference chased a fixed 0.5 USD, a few thousandths
 * of a pixel, for over two seconds after every rescale.
 */
export const SETTLE_SHARE = 0.0009

/**
 * The hero's trading-screen animation (SPEC RB-05), a port of the reference's
 * `[data-hxa]` engine in `site.js`. Every 200ms a frame advances a 32-frame
 * story: the brand changes, the size slider glides, Buy / Long is pressed, the
 * order fills and a position row appears. Twice a story the price ticks, and
 * every eighth tick a new candle slides in.
 *
 * Imperative on purpose: it rewrites a few dozen text nodes and the chart five
 * times a second, which is the reference's design and not something to route
 * through React state. `HeroExchange` renders the markup once and hands the
 * element here.
 *
 * Plays only while on screen, the tab is visible and the pointer is not over
 * the screen. Under `prefers-reduced-motion` it does not start at all: the
 * first brand and the server-rendered frame stay as they are.
 *
 * Returns a cleanup that stops every timer, frame and listener.
 */
export function startHeroEngine(wrap: HTMLElement, opts: { orderToast: string }): () => void {
  const q = <E extends Element = HTMLElement>(s: string) => {
    const el = wrap.querySelector<E & Element>(s)
    if (!el) throw new Error(`hero engine: missing ${s}`)
    return el as E
  }
  const qa = (s: string) => Array.from(wrap.querySelectorAll<HTMLElement>(s))

  const svg = q<SVGSVGElement>('.hx-svg')
  const axis = q('.hx-axis')
  const tag = q('.hx-tag')
  const volEl = q('[data-vol]')
  const mark = q('[data-mark]')
  const last = q('[data-last]')
  const pm = q('[data-pmark]')
  const pnl = q('[data-pnl]')
  const cd = q('[data-cd]')
  const asks = qa('.hx-r.a')
  const bids = qa('.hx-r.b')
  const sl = q('.hx-sl')
  const dots = qa('.hx-sl s')
  const sizeEl = q('[data-size]')
  const marginEl = q('[data-margin]')
  const buy = q('.hx-buy')
  const note = q('.hx-note')
  const tmsg = q('[data-tmsg]')
  const row = q('[data-row]')
  const rsize = q('[data-rsize]')
  const rentry = q('[data-rentry]')
  const pc = q('[data-pc]')
  const hx = q('.hx')

  const C: Candle[] = CANDLES.map((k) => [...k] as Candle)
  const [r0min, r0max] = priceRange(C)
  let smn = r0min
  let smx = r0max
  let tmn = smn
  let tmx = smx
  const step = tickStep(smn, smx)
  const MV = maxVolume(C)
  let extra = 0
  let sp = 0
  let entry = ENTRY
  let qty = QTY
  let px = ANCHOR
  let vol = 1.28

  // What is on screen, so a frame that would draw the same picture touches
  // nothing: rewriting the chart costs style, layout and paint for the whole
  // hero even when no coordinate moved.
  let shown: ChartMarkup = { svg: '', axis: '', tagTop: '' }
  function render() {
    const m = renderChart({ candles: C, min: smn, max: smx, step, maxVol: MV, extra, slide: sp })
    if (m.svg !== shown.svg) svg.innerHTML = m.svg
    if (m.axis !== shown.axis) axis.innerHTML = m.axis
    if (m.tagTop !== shown.tagTop) tag.style.top = m.tagTop
    shown = m
  }

  const cellText = (r: HTMLElement, which: 'first' | 'last') =>
    (which === 'first' ? r.firstElementChild : r.lastElementChild) as HTMLElement
  const SA = asks.map((r) => parseFloat(cellText(r, 'last').textContent ?? '0'))
  const SB = bids.map((r) => parseFloat(cellText(r, 'last').textContent ?? '0'))
  const BA = SA.slice()
  const BB = SB.slice()
  const nudge = (v: number, b0: number) =>
    Math.round(Math.min(b0 * 1.12, Math.max(b0 * 0.88, v * (0.95 + Math.random() * 0.1))) * 1e3) / 1e3

  function book(p: number, change: boolean) {
    const mid = Math.floor(p * 2) / 2
    if (change) {
      const n = 1 + (Math.random() < 0.5 ? 1 : 0)
      for (let j = 0; j < n; j++) {
        if (Math.random() < 0.5) {
          const i = Math.floor(Math.random() * asks.length)
          SA[i] = nudge(SA[i], BA[i])
        } else {
          const i = Math.floor(Math.random() * bids.length)
          SB[i] = nudge(SB[i], BB[i])
        }
      }
    }
    const sum = (a: number[]) => a.reduce((x, y) => x + y, 0)
    const M = Math.max(sum(SA), sum(SB)) / 0.88
    let c = 0
    for (let i = asks.length - 1; i >= 0; i--) {
      c += SA[i]
      cellText(asks[i], 'first').textContent = fmt(mid + 0.5 * (asks.length - i), 1)
      cellText(asks[i], 'last').textContent = SA[i].toFixed(3)
      asks[i].style.setProperty('--d', (c / M).toFixed(3))
    }
    c = 0
    for (let i = 0; i < bids.length; i++) {
      c += SB[i]
      cellText(bids[i], 'first').textContent = fmt(mid - 0.5 * i, 1)
      cellText(bids[i], 'last').textContent = SB[i].toFixed(3)
      bids[i].style.setProperty('--d', (c / M).toFixed(3))
    }
  }

  function texts(p: number) {
    px = p
    const t = fmt(p, 1)
    mark.textContent = t
    pm.textContent = t
    last.textContent = t
    tag.textContent = t
    const pl = (p - entry) * qty
    pnl.textContent = `${pl >= 0 ? '+' : '−'}${fmt(Math.abs(pl), 2)} USDC`
    pnl.className = pl >= 0 ? 'hx-up' : 'hx-dn'
  }

  let anim: { k: Candle; from: number; to: number; t: number; d: number } | null = null
  let slide: { t: number; d: number } | null = null
  let nTick = 0
  let raf = 0
  let lastTs = 0
  let drawnAt = 0
  let playing = false

  function tick() {
    const k = C[C.length - 1]
    const cur = k[3]
    if (++nTick % 8 === 0) {
      C.push([cur, cur, cur, cur, 0.05 + Math.random() * 0.07])
      extra = 1
      sp = 0
      slide = { t: 0, d: 1200 }
      ;[tmn, tmx] = priceRange(C.slice(1))
      book(cur, true)
      vol = vol >= 1.34 ? 1.27 : vol + 0.01
      volEl.textContent = `${vol.toFixed(2)}B USDT`
      kick()
      return
    }
    const tgt = ANCHOR + 220 * Math.sin(nTick / 11)
    const nc = Math.round((cur + (Math.random() - 0.5) * 26 + (tgt - cur) * 0.1) * 10) / 10
    k[4] += 0.01 + Math.random() * 0.025
    anim = { k, from: cur, to: nc, t: 0, d: 1400 }
    ;[tmn, tmx] = priceRange([...C.slice(extra), [0, Math.max(k[1], nc), Math.min(k[2], nc), 0, 0]])
    texts(nc)
    book(nc, true)
    kick()
  }

  function step2(ts: number) {
    raf = 0
    const dt = lastTs ? Math.min(50, ts - lastTs) : 16
    lastTs = ts
    let busy = false
    if (anim) {
      anim.t += dt
      const v = anim.from + (anim.to - anim.from) * ease(Math.min(1, anim.t / anim.d))
      anim.k[3] = v
      anim.k[1] = Math.max(anim.k[1], v)
      anim.k[2] = Math.min(anim.k[2], v)
      if (anim.t >= anim.d) {
        anim.k[3] = anim.to
        anim = null
      } else busy = true
    }
    if (slide) {
      slide.t += dt
      sp = Math.min(1, slide.t / slide.d)
      if (sp >= 1) {
        C.shift()
        extra = 0
        sp = 0
        slide = null
      } else busy = true
    }
    const a = Math.min(1, dt / 420)
    smn += (tmn - smn) * a
    smx += (tmx - smx) * a
    if (Math.abs(tmn - smn) + Math.abs(tmx - smx) > (smx - smn) * SETTLE_SHARE) busy = true
    else {
      smn = tmn
      smx = tmx
    }
    // Always draw the last frame of a move; in between, at most every CHART_FRAME_MS.
    if (!busy || ts - drawnAt >= CHART_FRAME_MS - 1) {
      drawnAt = ts
      render()
    }
    if (busy && playing) raf = requestAnimationFrame(step2)
    else lastTs = 0
  }

  function kick() {
    if (!raf && playing) raf = requestAnimationFrame(step2)
  }

  let mins = 3 * 60 + 29
  function countdown() {
    mins = mins > 0 ? mins - 1 : 8 * 60
    cd.textContent = `${Math.floor(mins / 60)}h ${mins % 60 < 10 ? '0' : ''}${mins % 60}m`
  }

  let brand = 0
  const setBrand = (n: number) => {
    brand = n
    wrap.setAttribute('data-b', String(n))
  }

  const SIZES = [0.25, 0.2, 0.3, 0.15]
  const MAXS = 0.4
  let si = 0
  let size = QTY
  let cnt = 0
  const setSize = (v: number) => {
    sizeEl.textContent = v.toFixed(3)
    marginEl.textContent = `${fmt((v * px) / 20, 1)} USDC`
  }

  function glide() {
    const from = size
    const to = SIZES[si++ % SIZES.length]
    size = to
    const pct = (to / MAXS) * 100
    sl.style.setProperty('--p', `${pct.toFixed(1)}%`)
    dots.forEach((d, i) => d.classList.toggle('on', i * 25 <= pct + 0.1))
    let t0 = 0
    if (cnt) cancelAnimationFrame(cnt)
    const run = (ts: number) => {
      if (!t0) t0 = ts
      const e = ease(Math.min(1, (ts - t0) / 900))
      setSize(from + (to - from) * e)
      cnt = e < 1 ? requestAnimationFrame(run) : 0
    }
    cnt = requestAnimationFrame(run)
  }

  function fill() {
    entry = px
    qty = size
    tmsg.textContent = opts.orderToast.replace('{size}', size.toFixed(3))
    rsize.textContent = `${size.toFixed(3)} BTC`
    rentry.textContent = fmt(px, 1)
    texts(px)
    note.classList.add('on')
  }

  function story(t: number) {
    if (t === 0) {
      setBrand((brand + 1) % 4)
      row.classList.remove('on', 'fresh')
      pc.textContent = '1'
    } else if (t === 9) glide()
    else if (t === 16) buy.classList.add('press')
    else if (t === 18) {
      buy.classList.remove('press')
      fill()
    } else if (t === 21) {
      row.classList.add('on', 'fresh')
      pc.textContent = '2'
    } else if (t === 25) row.classList.remove('fresh')
    else if (t === 27) note.classList.remove('on')
  }

  let f = 3
  let timer: ReturnType<typeof setInterval> | null = null
  let visible = false
  let held = false

  function frame() {
    f++
    const t = f % 32
    if (f % 300 === 0) countdown()
    if (t === 6 || t === 22) tick()
    story(t)
  }

  function sync() {
    const go = visible && !held && !document.hidden
    playing = go
    if (go && !timer) {
      timer = setInterval(frame, 200)
      kick()
    }
    if (!go && timer) {
      clearInterval(timer)
      timer = null
      if (raf) {
        cancelAnimationFrame(raf)
        raf = 0
        lastTs = 0
      }
    }
  }

  // The server rendered the finished first frame; start from the reference's
  // opening state instead: one position, the new row about to appear.
  render()
  texts(C[C.length - 1][3])
  book(C[C.length - 1][3], false)
  row.style.transition = 'none'
  row.classList.remove('on')
  pc.textContent = '1'
  void row.offsetWidth
  row.style.transition = ''

  const enter = () => {
    held = true
    sync()
  }
  const leave = () => {
    held = false
    sync()
  }
  hx.addEventListener('mouseenter', enter)
  hx.addEventListener('mouseleave', leave)
  document.addEventListener('visibilitychange', sync)
  const io = new IntersectionObserver(
    (es) => {
      for (const e of es) visible = e.isIntersecting
      sync()
    },
    { threshold: 0.2 }
  )
  io.observe(wrap)

  return () => {
    io.disconnect()
    hx.removeEventListener('mouseenter', enter)
    hx.removeEventListener('mouseleave', leave)
    document.removeEventListener('visibilitychange', sync)
    if (timer) clearInterval(timer)
    if (raf) cancelAnimationFrame(raf)
    if (cnt) cancelAnimationFrame(cnt)
  }
}
