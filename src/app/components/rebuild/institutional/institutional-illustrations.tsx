import { Fragment, type CSSProperties } from 'react'
import type { StringProps } from '../string-props'

/**
 * The Institutional page's drawings, transcribed from the reference: the
 * hero's routing mesh (`.r21-ihub`) and the four product cards' pictures
 * (`.r15-ill`). Their words come in as catalog strings, except product names
 * and tickers, which are the same in every language. All are decoration
 * beside text that says the same (`aria-hidden` on their containers).
 *
 * Coordinates are the reference's. The page's CSS styles and animates the
 * parts by class: the order runs along the lit route, node by node.
 */

const AXES = [130, 250, 370, 490, 610, 730] as const

type Segment = readonly [number, number, number, number]

const MESH: readonly Segment[] = [
  [183.3, 246.7, 343.3, 246.7],
  [343.3, 246.7, 423.3, 393.3],
  [343.3, 246.7, 263.3, 393.3],
  [343.3, 246.7, 503.3, 246.7],
  [503.3, 246.7, 583.3, 393.3],
  [503.3, 246.7, 423.3, 393.3],
  [503.3, 246.7, 663.3, 246.7],
  [663.3, 246.7, 583.3, 393.3],
  [263.3, 393.3, 183.3, 540],
  [263.3, 393.3, 423.3, 393.3],
  [423.3, 393.3, 503.3, 540],
  [423.3, 393.3, 343.3, 540],
  [423.3, 393.3, 583.3, 393.3],
  [583.3, 393.3, 663.3, 540],
  [583.3, 393.3, 503.3, 540],
  [183.3, 540, 263.3, 686.7],
  [183.3, 540, 343.3, 540],
  [343.3, 540, 263.3, 686.7],
  [343.3, 540, 503.3, 540],
  [503.3, 540, 583.3, 686.7],
  [503.3, 540, 423.3, 686.7],
  [503.3, 540, 663.3, 540],
  [663.3, 540, 583.3, 686.7],
  [263.3, 686.7, 423.3, 686.7],
]

type Point = readonly [number, number]

/** The mesh's other nodes, unlit. */
const NODES: readonly Point[] = [
  [343.3, 246.7],
  [503.3, 246.7],
  [663.3, 246.7],
  [423.3, 393.3],
  [583.3, 393.3],
  [183.3, 540],
  [503.3, 540],
  [663.3, 540],
  [263.3, 686.7],
]

/** The lit route, in the order the packet runs it. */
const ROUTE: readonly Point[] = [
  [183.3, 246.7],
  [263.3, 393.3],
  [343.3, 540],
  [423.3, 686.7],
  [583.3, 686.7],
]

/** The hero's routing mesh: an order finds its route across the venues. */
export function HubArt() {
  return (
    <svg className="r21-ihub-svg" viewBox="121 160 618 640" fill="none" focusable="false">
      {AXES.map((x) => (
        <line key={x} className="ih-ax" x1={x} y1="160" x2={x} y2="800" />
      ))}
      <g className="ih-mesh">
        {MESH.map(([x1, y1, x2, y2]) => (
          <line key={`${x1},${y1},${x2},${y2}`} x1={x1} y1={y1} x2={x2} y2={y2} />
        ))}
      </g>
      <polyline className="ih-route" points={ROUTE.map(([x, y]) => `${x},${y}`).join(' ')} />
      <g className="ih-nd">
        {NODES.map(([cx, cy]) => (
          <circle key={`${cx},${cy}`} cx={cx} cy={cy} r="2.7" />
        ))}
      </g>
      <g className="ih-nd ih-on">
        {ROUTE.map(([cx, cy], i) => (
          <circle key={`${cx},${cy}`} cx={cx} cy={cy} r="3.2" style={{ '--i': i } as CSSProperties} />
        ))}
      </g>
      <circle className="ih-pk" cx={ROUTE[0][0]} cy={ROUTE[0][1]} r="4" />
    </svg>
  )
}

/** dTWAP: four slices, two filled, the third filling; the clock beside them. */
export function TwapArt({ slices }: { slices: readonly StringProps[] }) {
  const fills = [150, 150, 96, null] as const
  return (
    <svg viewBox="0 0 260 168" focusable="false">
      {slices.map((slice, i) => {
        const y = 44 + i * 26
        const fill = fills[i]
        return (
          <Fragment key={y}>
            <circle className={i < 2 ? 'slot on' : 'slot'} cx="28" cy={y} r="5" />
            <line className="trk" x1="42" y1={y} x2="150" y2={y} />
            {fill !== null && <line className="fill" x1="42" y1={y} x2={fill} y2={y} />}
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
      <path className="ln" d={LIMIT_CURVE} />
      <circle className="dot" cx="214" cy="58" r="5" />
      <text className="lab ac" x="168" y="84" {...filled} />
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

/** Swap Aggregator: three routes from ETH to USDC, the best quote on top. */
export function SwapArt({ solverQuote }: { solverQuote: StringProps }) {
  return (
    <svg viewBox="0 0 260 168" focusable="false">
      <path className="rt hi" d="M60,84 C105,22 155,22 200,84" />
      <path className="rt" d="M60,84 L200,84" />
      <path className="rt" d="M60,84 C105,146 155,146 200,84" />
      <text className="q ac" x="104" y="34" {...solverQuote} />
      <text className="q" x="118" y="78">
        AMM
      </text>
      <text className="q" x="104" y="144" {...solverQuote} />
      <circle className="tok" cx="40" cy="84" r="21" />
      <text className="toklab" x="40" y="87.5">
        ETH
      </text>
      <circle className="tok" cx="220" cy="84" r="21" />
      <text className="toklab" x="220" y="87.5">
        USDC
      </text>
    </svg>
  )
}
