'use client'

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'

/** One catalog string, rendered on the server, with its own language (#103). */
export interface Copy {
  node: ReactNode
  lang?: 'en'
}

export const SPOT_KEYS = ['twap', 'limit', 'sltp', 'swap'] as const
export type SpotKey = (typeof SPOT_KEYS)[number]

export interface SpotWidgetCopy {
  label: string
  labelLang?: 'en'
  tabs: Record<SpotKey, Copy>
  caps: Record<SpotKey, Copy>
  youPay: Copy
  youReceive: Copy
  rate: Copy
  bestRoute: Copy
  formerly: Copy
  limitSell: Copy
  limitLevel: Copy
  limitFilled: Copy
  twapSell: Copy
  twapFilled: Copy
  twapTrades: Copy
  twapInterval: Copy
  sltpPosition: Copy
  sltpTakeProfit: Copy
  sltpEntry: Copy
  sltpStopLoss: Copy
  sltpHit: Copy
}

/** How long each product stays up while the widget cycles on its own. */
export const SPOT_CYCLE_MS = 3800

/**
 * The dSPOT widget (SPEC RB-05): the four products in one trading widget,
 * cycling TWAP, Limit, Stop loss and take profit, Swap. A port of the
 * reference's `[data-sw]` script.
 *
 * Cycles only while at least a quarter of it is on screen. Hovering or
 * focusing it holds the cycle; choosing a tab stops it for good, because the
 * reader has taken over. Under `prefers-reduced-motion` it never cycles.
 *
 * The tabs are toggle buttons (`aria-pressed`), as in the reference: the
 * panels are an illustration and stay `aria-hidden`, so there is no tab panel
 * to point a tab at.
 */
export function SpotWidget({ copy }: { copy: SpotWidgetCopy }) {
  const ref = useRef<HTMLDivElement>(null)
  const [k, setK] = useState<SpotKey>('twap')
  const [user, setUser] = useState(false)
  // Hover and focus each hold the cycle; leaving one must not release the other.
  const [hovered, setHovered] = useState(false)
  const [focused, setFocused] = useState(false)
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const io = new IntersectionObserver((es) => es.forEach((e) => setVisible(e.isIntersecting)), { threshold: 0.25 })
    io.observe(el)
    return () => io.disconnect()
  }, [])

  useEffect(() => {
    if (user || hovered || focused || !visible || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const t = setTimeout(() => setK((cur) => SPOT_KEYS[(SPOT_KEYS.indexOf(cur) + 1) % SPOT_KEYS.length]), SPOT_CYCLE_MS)
    return () => clearTimeout(t)
  }, [k, user, hovered, focused, visible])

  const panel = (key: SpotKey, children: ReactNode) => (
    <div className={key === k ? 'sw-p on' : 'sw-p'} data-k={key}>
      {children}
    </div>
  )
  const c = copy

  return (
    <div
      ref={ref}
      className="sw"
      data-sw=""
      data-k={k}
      role="group"
      aria-label={c.label}
      lang={c.labelLang}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocus={() => setFocused(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setFocused(false)
      }}
    >
      <div className="lx-bar">
        <span className="lx-dots" aria-hidden="true">
          <i />
          <i />
          <i />
        </span>
        <span className="lx-url">app.yourdex.xyz</span>
        <span className="sw-api" aria-hidden="true">
          <i />
          dSPOT
        </span>
      </div>
      <div className="sw-tabs">
        {SPOT_KEYS.map((key) => (
          <button
            key={key}
            type="button"
            className={key === k ? 'sw-tab on' : 'sw-tab'}
            data-k={key}
            aria-pressed={key === k}
            lang={c.tabs[key].lang}
            onClick={() => {
              setUser(true)
              setK(key)
            }}
          >
            {c.tabs[key].node}
          </button>
        ))}
      </div>
      <div className="sw-panels" aria-hidden="true">
        {panel(
          'swap',
          <>
            <div className="sw-f">
              <span className="l" lang={c.youPay.lang}>
                {c.youPay.node}
              </span>
              <b>1.50</b>
              <span className="tok">
                <TokenMark token="eth" />
                ETH
              </span>
            </div>
            <div className="sw-flip">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M12 5v14M6 13l6 6 6-6" />
              </svg>
            </div>
            <div className="sw-f">
              <span className="l" lang={c.youReceive.lang}>
                {c.youReceive.node}
              </span>
              <b className="sw-out">5,184.20</b>
              <span className="tok">
                <TokenMark token="usdc" />
                USDC
              </span>
            </div>
            <div className="sw-rate">
              <span lang={c.rate.lang}>{c.rate.node}</span>
              <span className="v">1 ETH = 3,456.13 USDC</span>
            </div>
            <div className="sw-route">
              <span className="rt-dots">
                <i />
                <i />
                <i />
              </span>
              <span className="rt-txt" lang={c.bestRoute.lang}>
                {c.bestRoute.node}
              </span>
              <span className="was" lang={c.formerly.lang}>
                {c.formerly.node}
              </span>
            </div>
            <div className="sw-btn" lang={c.tabs.swap.lang}>
              {c.tabs.swap.node}
            </div>
          </>
        )}
        {panel(
          'limit',
          <>
            <div className="sw-f">
              <span className="l" lang={c.limitSell.lang}>
                {c.limitSell.node}
              </span>
              <b>3,700.00</b>
              <span className="tok">
                <TokenMark token="usdc" />
                USDC
              </span>
            </div>
            <div className="sw-ch">
              <div className="lvl lim" style={{ top: '24%' }}>
                <span lang={c.limitLevel.lang}>{c.limitLevel.node}</span>
              </div>
              <svg viewBox="0 0 400 140" preserveAspectRatio="none" focusable="false">
                <defs>
                  <linearGradient id="swLimA" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0" stopColor="#da88de" stopOpacity=".28" />
                    <stop offset="1" stopColor="#da88de" stopOpacity="0" />
                  </linearGradient>
                </defs>
                <path
                  className="ch-a"
                  d="M0 118 L28 112 L56 120 L84 98 L112 104 L140 86 L168 92 L196 74 L224 82 L252 62 L280 68 L308 50 L336 33.6 L336 140 L0 140 Z"
                  fill="url(#swLimA)"
                />
                <path
                  className="ch-l"
                  pathLength={1}
                  d="M0 118 L28 112 L56 120 L84 98 L112 104 L140 86 L168 92 L196 74 L224 82 L252 62 L280 68 L308 50 L336 33.6"
                />
              </svg>
              <span className="mk pink" style={{ left: '84%', top: '24%' }} />
              <span
                className="sw-chip ok"
                style={{ top: 'calc(24% + 10px)', bottom: 'auto' }}
                lang={c.limitFilled.lang}
              >
                {c.limitFilled.node}
              </span>
            </div>
          </>
        )}
        {panel(
          'twap',
          <>
            <div className="sw-f">
              <span className="l" lang={c.twapSell.lang}>
                {c.twapSell.node}
              </span>
              <b>40.00</b>
              <span className="tok">
                <TokenMark token="eth" />
                ETH
              </span>
            </div>
            <div className="sw-ch tw">
              <svg viewBox="0 0 400 100" preserveAspectRatio="none" focusable="false">
                <path
                  className="tw-line"
                  d="M0 70 L25 62 L50 74 L75 66 L100 58 L125 64 L150 52 L175 60 L200 70 L225 62 L250 54 L275 60 L300 48 L325 56 L350 64 L375 52 L400 58"
                />
              </svg>
              {TWAP_DOTS.map((top, n) => (
                <span
                  key={n}
                  className="tw-dot"
                  style={{ '--n': n, left: `${6.25 + n * 12.5}%`, top: `${top}%` } as CSSProperties}
                />
              ))}
              <span className="sw-chip ok" style={{ top: '10px', bottom: 'auto' }} lang={c.twapFilled.lang}>
                {c.twapFilled.node}
              </span>
            </div>
            <div className="tw-seg">
              {TWAP_DOTS.map((_, n) => (
                <i key={n} style={{ '--n': n } as CSSProperties} />
              ))}
            </div>
            <div className="tw-meta">
              <span lang={c.twapTrades.lang}>{c.twapTrades.node}</span>
              <span lang={c.twapInterval.lang}>{c.twapInterval.node}</span>
            </div>
          </>
        )}
        {panel(
          'sltp',
          <>
            <div className="sw-f">
              <span className="l" lang={c.sltpPosition.lang}>
                {c.sltpPosition.node}
              </span>
              <b>2.00</b>
              <span className="tok">
                <TokenMark token="eth" />
                ETH
              </span>
            </div>
            <div className="sw-ch">
              <div className="band tp" />
              <div className="band sl" />
              <div className="lvl tp" style={{ top: '18%' }}>
                <span lang={c.sltpTakeProfit.lang}>{c.sltpTakeProfit.node}</span>
              </div>
              <div className="lvl en" style={{ top: '52%' }}>
                <span lang={c.sltpEntry.lang}>{c.sltpEntry.node}</span>
              </div>
              <div className="lvl sl" style={{ top: '84%' }}>
                <span lang={c.sltpStopLoss.lang}>{c.sltpStopLoss.node}</span>
              </div>
              <svg viewBox="0 0 400 140" preserveAspectRatio="none" focusable="false">
                <path
                  className="ch-l g"
                  pathLength={1}
                  d="M0 72.8 L30 80 L60 92 L90 104 L120 98 L150 86 L180 90 L210 70 L240 62 L270 50 L300 54 L330 36 L344 25.2"
                />
              </svg>
              <span className="mk green" style={{ left: '86%', top: '18%' }} />
              <span className="sw-chip ok" style={{ top: 'calc(18% + 10px)', bottom: 'auto' }} lang={c.sltpHit.lang}>
                {c.sltpHit.node}
              </span>
            </div>
          </>
        )}
      </div>
      <div className="sw-foot" aria-hidden="true">
        <span className="sw-caps">
          {(['swap', 'limit', 'twap', 'sltp'] as const).map((key) => (
            <span key={key} className={`c-${key}`} lang={c.caps[key].lang}>
              {c.caps[key].node}
            </span>
          ))}
        </span>
        <span className="sw-prog">
          <i />
          <i />
          <i />
          <i />
        </span>
      </div>
    </div>
  )
}

/**
 * A token's mark, round, beside its ticker. Decorative: the ticker follows as
 * text, and the panels are `aria-hidden` anyway. Plain `<img>` because
 * next/image does not optimise SVG.
 */
function TokenMark({ token }: { token: 'eth' | 'usdc' }) {
  // eslint-disable-next-line @next/next/no-img-element -- 15px SVG mark; next/image would not optimise it
  return <img className="tk" src={`/rebuild/home/tokens/${token}.svg`} alt="" width={15} height={15} />
}

/** Vertical position (%) of each of the eight TWAP fills on the price line. */
const TWAP_DOTS = [62, 66, 64, 60, 62, 60, 56, 52]
