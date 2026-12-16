import { Fragment, type ReactNode } from 'react'
import type { StringProps } from '../string-props'
import { CycleSvg } from './cycle-svg'
import './product-cards.css'

/**
 * The four product cards (dTWAP, dLIMIT, dSLTP, Swap Aggregator) shared by
 * dSPOT's modules and Institutional's products, so both pages draw one card:
 * the same padding, picture, type and link line (design QA, 16 Dec). The
 * values are Institutional's. Each page keeps its own row around them:
 * Institutional's swipes on a phone, dSPOT's stacks.
 *
 * The pictures are the reference's, in one class vocabulary. They render a
 * still frame; dSPOT's stylesheet animates the marked parts (`draw`, `pop`,
 * `poplab`, `bob`, `fill`, `hi`), and `live` steps the Swap Aggregator's
 * routes. Words in them come in as catalog strings, except product names and
 * tickers, which are the same in every language.
 */

const EXTERNAL = { target: '_blank', rel: 'noopener' } as const

export function ProductCard({
  href,
  art,
  kicker,
  name,
  body,
  link,
}: {
  href: string
  art: ReactNode
  kicker: StringProps
  name: StringProps
  body: StringProps
  /** The guide's link words. */
  link: StringProps
}) {
  return (
    <a className="x-link pc-card" href={href} {...EXTERNAL}>
      <div className="pc-ill" aria-hidden="true">
        {art}
      </div>
      <span className="pc-k" {...kicker} />
      <h3 {...name} />
      <p {...body} />
      <span className="link-arrow" {...link} />
    </a>
  )
}

/** How far each slice has filled in the still frame: two done, the third half way, the fourth waiting. */
const SLICE_FILL = ['fill', 'fill', 'fill half', 'fill none'] as const

/** dTWAP: four slices filling in turn; the clock beside them. */
export function TwapArt({ slices }: { slices: readonly StringProps[] }) {
  return (
    <svg viewBox="0 0 260 168" focusable="false">
      {slices.map((slice, i) => {
        const y = 44 + i * 26
        return (
          <Fragment key={y}>
            <circle className={i < 2 ? 'slot on' : 'slot'} cx="28" cy={y} r="5" />
            <line className="trk" x1="42" y1={y} x2="150" y2={y} />
            <line className={SLICE_FILL[i]} x1="42" y1={y} x2="150" y2={y} />
            <text className="q" x="158" y={y + 3} {...slice} />
          </Fragment>
        )
      })}
      <circle className="tok" cx="222" cy="84" r="28" />
      <line className="hi" x1="222" y1="84" x2="236" y2="96" />
      <circle className="dot" cx="222" cy="84" r="3" />
    </svg>
  )
}

const LIMIT_CURVE = 'M14,128 C40,120 52,96 74,104 S110,132 130,112 S160,74 182,70 S204,62 214,58 L246,42'

/** dLIMIT: the price climbing to the target line and filling there. */
export function LimitArt({ target, filled }: { target: StringProps; filled: StringProps }) {
  return (
    <svg viewBox="0 0 260 168" focusable="false">
      {[40, 90, 140, 190, 240].map((x) => (
        <line key={x} className="ax" x1={x} y1="14" x2={x} y2="154" />
      ))}
      <path className="area" d={`${LIMIT_CURVE} L246,154 L14,154 Z`} />
      <line className="dash" x1="14" y1="58" x2="246" y2="58" />
      <text className="lab ac" x="16" y="49" {...target} />
      <path className="ln draw" d={LIMIT_CURVE} />
      <circle className="dot pop" cx="214" cy="58" r="5" />
      <text className="lab ac poplab" x="168" y="84" {...filled} />
    </svg>
  )
}

/** dSLTP: the price between its take-profit and stop-loss lines. */
export function SltpArt({ takeProfit, stopLoss }: { takeProfit: StringProps; stopLoss: StringProps }) {
  return (
    <svg viewBox="0 0 260 168" focusable="false">
      <line className="tp" x1="14" y1="40" x2="246" y2="40" />
      <text className="tplab" x="16" y="31" {...takeProfit} />
      <line className="sl" x1="14" y1="128" x2="246" y2="128" />
      <text className="sllab" x="16" y="148" {...stopLoss} />
      <path className="ln" d="M14,92 C40,80 60,100 84,88 S120,70 140,86 S180,98 200,84 L214,84" />
      <circle className="bob" cx="214" cy="84" r="4.5" />
    </svg>
  )
}

/**
 * Swap Aggregator: three routes from ETH to USDC, the best quote lit. With
 * `live`, the best quote changes hands every 1.6s (`useCycle`: the route takes
 * `on`, its quote `best`).
 */
export function SwapArt({ solverQuote, live }: { solverQuote: StringProps; live?: boolean }) {
  const parts = (
    <>
      <path className="rt on" d="M60,84 C105,22 155,22 200,84" />
      <path className="rt" d="M60,84 L200,84" />
      <path className="rt" d="M60,84 C105,146 155,146 200,84" />
      <text className="q best" data-q="" x="104" y="34" {...solverQuote} />
      <text className="q" data-q="" x="118" y="78">
        AMM
      </text>
      <text className="q" data-q="" x="104" y="144" {...solverQuote} />
      <circle className="tok" cx="40" cy="84" r="21" />
      <text className="toklab" x="40" y="87.5">
        ETH
      </text>
      <circle className="tok" cx="220" cy="84" r="21" />
      <text className="toklab" x="220" y="87.5">
        USDC
      </text>
    </>
  )
  if (live) {
    return (
      <CycleSvg items=".rt" ms={1600} viewBox="0 0 260 168">
        {parts}
      </CycleSvg>
    )
  }
  return (
    <svg viewBox="0 0 260 168" focusable="false">
      {parts}
    </svg>
  )
}
