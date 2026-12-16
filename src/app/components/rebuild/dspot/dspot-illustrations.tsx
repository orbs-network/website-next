import type { StringProps } from '../string-props'
import { CycleSvg } from './cycle-svg'
import { wavePaths } from './hero-waves'

/**
 * The dSPOT page's drawings, transcribed from the reference markup: the hero's
 * stack of order types and the three best-execution pictures (the module
 * cards' pictures are shared with Institutional, in `product-cards.tsx`). All decoration (`aria-hidden`); the words in them
 * come from the catalog like the rest of the page's copy, except product names
 * and tickers, which are the same in every language.
 *
 * Coordinates are the reference's. The page's CSS styles the parts by class.
 */

/** The four layers, top to bottom: the order types, then the Swap Aggregator. */
const LAYERS = ['dTWAP', 'dLIMIT', 'dSLTP', 'SWAP AGGREGATOR'] as const
const RAILS = [70, 150, 310, 390] as const

/** The hero's stack of order types, lit one after another (`.rvb-lyr.on`). */
export function HeroArt() {
  return (
    <CycleSvg items=".rvb-lyr" ms={1700} viewBox="0 0 460 520">
      <defs>
        <linearGradient id="rvbGrad" x1="0" y1="0" x2="460" y2="520" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#da88de" />
          <stop offset=".5" stopColor="#5e75e8" />
          <stop offset="1" stopColor="#80c6eb" />
        </linearGradient>
      </defs>
      <polygon className="rvb-art-faint" points="230,22 436.1,141 436.1,379 230,498 23.9,379 23.9,141" />
      <line className="rvb-art-line" x1="230" y1="40" x2="230" y2="480" opacity=".5" />
      {RAILS.map((x) => (
        <line key={x} className="rvb-art-line" x1={x} y1="64" x2={x} y2="456" opacity=".55" />
      ))}
      {wavePaths().map((d, i) => (
        <path key={i} className="rvb-wave" d={d} />
      ))}
      {LAYERS.map((name, i) => {
        const o = i * 100
        return (
          <g key={name} className={i === 0 ? 'rvb-lyr on' : 'rvb-lyr'}>
            <polygon points={`230,${64 + o} 380,${110 + o} 230,${156 + o} 80,${110 + o}`} />
            <text x="230" y={114 + o}>
              {name}
            </text>
          </g>
        )
      })}
      {LAYERS.flatMap((name, i) =>
        [70, 390].map((cx) => <circle key={`${name}${cx}`} className="rvb-node" cx={cx} cy={110 + i * 100} r="3" />)
      )}
      <circle className="rvb-drop" cx="230" cy="62" r="3.5" />
    </CycleSvg>
  )
}

/** Competitive pricing: four quotes, the best one standing out above the AMM fallback. */
export function PricingChart({
  bestQuote,
  solver,
  fallback,
}: {
  bestQuote: StringProps
  solver: StringProps
  fallback: StringProps
}) {
  return (
    <svg viewBox="0 0 260 168" focusable="false">
      <line className="ax" x1="24" y1="134" x2="236" y2="134" />
      <rect className="box" x="44" y="70" width="30" height="64" />
      <rect className="box best" x="92" y="40" width="30" height="94" />
      <rect className="box" x="140" y="82" width="30" height="52" />
      <rect className="box" x="188" y="98" width="30" height="36" />
      <line className="dash" x1="24" y1="98" x2="236" y2="98" />
      <text className="lab ac" x="92" y="31" {...bestQuote} />
      {[47, 95, 143].map((x) => (
        <text key={x} className="q" x={x} y="150" {...solver} />
      ))}
      <text className="q" x="193" y="150">
        AMM
      </text>
      <text className="lab" x="178" y="91" {...fallback} />
    </svg>
  )
}

/** Self custody: the tokens stay in the wallet until the fill. */
export function CustodyChart({ wallet, untilFill }: { wallet: StringProps; untilFill: StringProps }) {
  return (
    <svg viewBox="0 0 260 168" focusable="false">
      <rect className="box" x="18" y="40" width="106" height="88" />
      <line className="ax" x1="18" y1="62" x2="124" y2="62" />
      <text className="lab" x="28" y="55" {...wallet} />
      <circle className="tok" cx="71" cy="96" r="18" />
      <text className="toklab" x="71" y="99.5">
        ETH
      </text>
      <line className="dash" x1="124" y1="96" x2="214" y2="96" />
      <text className="lab ac" x="169" y="86" textAnchor="middle" {...untilFill} />
      <circle className="tok" cx="234" cy="96" r="16" />
      <text className="toklab" x="234" y="99.5">
        USDC
      </text>
    </svg>
  )
}

/** Onchain settlement: a row of blocks, the swap settled in the last. */
export function SettlementChart({
  block,
  settled,
  swap,
}: {
  block: StringProps
  settled: StringProps
  swap: StringProps
}) {
  return (
    <svg viewBox="0 0 260 168" focusable="false">
      {[66, 122, 178].map((x) => (
        <line key={x} className="ax" x1={x} y1="84" x2={x + 16} y2="84" />
      ))}
      {[26, 82, 138, 194].map((x) => (
        <rect key={x} className={x === 194 ? 'box best' : 'box'} x={x} y="64" width="40" height="40" />
      ))}
      <path className="hi" d="M205,84 l7,7 l12,-14" />
      {[30, 86, 142].map((x) => (
        <text key={x} className="q" x={x} y="122" {...block} />
      ))}
      <text className="lab ac" x="194" y="54" {...settled} />
      <text className="q" x="198" y="122" {...swap} />
    </svg>
  )
}
