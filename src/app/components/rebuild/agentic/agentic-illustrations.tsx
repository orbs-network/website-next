import type { CSSProperties } from 'react'
import type { StringProps } from '../string-props'
import { VERIFY_WAVES } from './verify-waves'
import { VerifyOrb } from './verify-orb'

/**
 * The Agentic page's drawings, transcribed from the reference: the four
 * execution tools' pictures (`.r15-ill`) and the verification diagram
 * (`svg.sg-ag`). Their words come in as catalog strings; the shapes are fixed.
 * All are decoration beside text that says the same (`aria-hidden` on their
 * containers).
 */

export function AutoSwapArt({ route, guard }: { route: StringProps; guard: StringProps }) {
  return (
    <svg viewBox="0 0 260 168" focusable="false">
      <path className="rt hi" d="M60,84 C105,22 155,22 200,84" />
      <path className="rt" d="M60,84 L200,84" />
      <path className="rt" d="M60,84 C105,146 155,146 200,84" />
      <text className="lab ac" x="98" y="30" {...route} />
      <circle className="tok" cx="40" cy="84" r="21" />
      <text className="toklab" x="40" y="87.5">
        ETH
      </text>
      <circle className="tok" cx="220" cy="84" r="21" />
      <text className="toklab" x="220" y="87.5">
        USDC
      </text>
      <text className="q" x="96" y="150" {...guard} />
    </svg>
  )
}

const LIMIT_CURVE = 'M14,128 C40,120 52,96 74,104 S110,132 130,112 S160,74 182,70 S204,62 214,58 L246,42'

export function AutoLimitArt({ target, filled }: { target: StringProps; filled: StringProps }) {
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

export function SecureSwapArt({
  agent,
  oracle,
  swap,
  cosigned,
}: {
  agent: StringProps
  oracle: StringProps
  swap: StringProps
  cosigned: StringProps
}) {
  return (
    <svg viewBox="0 0 260 168" focusable="false">
      <rect className="box" x="22" y="34" width="84" height="34" />
      <text className="lab" x="34" y="55" {...agent} />
      <path className="hi" d="M88,51 l4,4 l8,-9" />
      <rect className="box" x="22" y="100" width="84" height="34" />
      <text className="lab" x="34" y="121" {...oracle} />
      <path className="hi" d="M88,117 l4,4 l8,-9" />
      <path className="rt" d="M106,51 C134,51 134,84 154,84" />
      <path className="rt" d="M106,117 C134,117 134,84 154,84" />
      <circle className="tok best" cx="166" cy="84" r="12" />
      <path className="hi" d="M160,84 l4,4 l7,-8" />
      <line className="rt" x1="178" y1="84" x2="194" y2="84" />
      <rect className="box" x="194" y="67" width="46" height="34" />
      <text className="lab" x="203" y="88" {...swap} />
      <text className="lab ac" x="134" y="62" {...cosigned} />
    </svg>
  )
}

export function TwapArt({ label, slices }: { label: StringProps; slices: readonly StringProps[] }) {
  const xs = [44, 98, 152, 206]
  return (
    <svg viewBox="0 0 260 168" focusable="false">
      <line className="ax" x1="24" y1="134" x2="236" y2="134" />
      {xs.map((x) => (
        <line key={x} className="ax" x1={x} y1="30" x2={x} y2="134" />
      ))}
      {xs.map((x, i) => (
        <rect key={x} className={i < 3 ? 'box best' : 'box'} x={x - 12} y="90" width="24" height="44" />
      ))}
      <line className="dash" x1="24" y1="72" x2="236" y2="72" />
      <text className="lab ac" x="26" y="64" {...label} />
      {slices.map((slice, i) => (
        <text key={i} className="q" x={xs[i] - 10} y="150" {...slice} />
      ))}
    </svg>
  )
}

/** The diagram's labels: a title and a verb under each of its four stations. */
export interface VerifyLabels {
  agent: StringProps
  tool: StringProps
  oracle: StringProps
  contracts: StringProps
  decides: StringProps
  submits: StringProps
  checks: StringProps
  enforces: StringProps
}

const GRADIENT_STOPS = (
  <>
    <stop offset="0" stopColor="#da88de" />
    <stop offset=".5" stopColor="#5e75e8" />
    <stop offset="1" stopColor="#80c6eb" />
  </>
)

/** One isometric slab: its two sides, then its top. */
function Slab({ sides, top }: { sides: [string, string]; top: string }) {
  return (
    <>
      <polygon className="sd" points={sides[0]} />
      <polygon className="sd r" points={sides[1]} />
      <polygon className="tp" points={top} />
    </>
  )
}

/**
 * The verification diagram, wide (beside the steps on a large screen) or tall
 * (on a phone): agent, tool, oracle and contracts, joined by the segments the
 * current step lights (`data-s`), each station marked by `data-k`.
 */
export function VerifyDiagram({ diagram, labels }: { diagram: 'wide' | 'tall'; labels: VerifyLabels }) {
  return diagram === 'wide' ? <WideDiagram labels={labels} /> : <TallDiagram labels={labels} />
}

function WideDiagram({ labels: l }: { labels: VerifyLabels }) {
  return (
    <svg
      className="sg sg-ag"
      viewBox="0 0 1000 240"
      aria-hidden="true"
      focusable="false"
      style={{ '--g': 'url(#r10gAg)' } as CSSProperties}
    >
      <defs>
        <linearGradient id="r10gAg" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="1000" y2="240">
          {GRADIENT_STOPS}
        </linearGradient>
      </defs>
      {VERIFY_WAVES.map((d, i) => (
        <path key={i} className="sg-wave" d={d} />
      ))}
      {[
        ['M176,112 L324,112', 1],
        ['M436,112 L584,112', 2],
        ['M696,112 L834,112', 3],
      ].map(([d, s]) => (
        <Segment key={s} d={String(d)} s={Number(s)} />
      ))}
      <g className="sg-st" data-k="0">
        <polygon className="tp" points="120,82 146.1,97 120,112 93.9,97" />
        <polygon className="sd" points="93.9,97 120,112 120,142 93.9,127" />
        <polygon className="sd r" points="120,112 146.1,97 146.1,127 120,142" />
        <circle className="sg-node sg-core" cx="120" cy="97" r="3.2" />
        <text className="lab" x="120" y="176" {...l.agent} />
        <text className="sub" x="120" y="195" {...l.decides} />
      </g>
      <g className="sg-st" data-k="1">
        <g className="sg-lyr mini">
          <Slab
            sides={['334,120 380,136 380,142 334,126', '380,136 426,120 426,126 380,142']}
            top="380,104 426,120 380,136 334,120"
          />
        </g>
        <g className="sg-lyr mini up">
          <Slab
            sides={['334,98 380,114 380,120 334,104', '380,114 426,98 426,104 380,120']}
            top="380,82 426,98 380,114 334,98"
          />
        </g>
        <text className="glyph" x="380" y="102">
          &lt;/&gt;
        </text>
        <text className="lab" x="380" y="176" {...l.tool} />
        <text className="sub" x="380" y="195" {...l.submits} />
      </g>
      <g className="sg-st" data-k="2">
        <circle className="r21-orb-bg" cx="640" cy="112" r="30" />
        <VerifyOrb diagram="wide" />
        <circle className="ring" cx="640" cy="112" r="40" />
        <path className="tick" d="M631,113 L638,120 L651,104" />
        <text className="lab" x="640" y="176" {...l.oracle} />
        <text className="sub" x="640" y="195" {...l.checks} />
      </g>
      <g className="sg-st" data-k="3">
        <g className="sg-lyr mini">
          <Slab
            sides={['846,130 890,145 890,150 846,135', '890,145 934,130 934,135 890,150']}
            top="890,115 934,130 890,145 846,130"
          />
        </g>
        <g className="sg-lyr mini">
          <Slab
            sides={['846,114 890,129 890,134 846,119', '890,129 934,114 934,119 890,134']}
            top="890,99 934,114 890,129 846,114"
          />
        </g>
        <g className="sg-lyr mini up">
          <Slab
            sides={['846,98 890,113 890,118 846,103', '890,113 934,98 934,103 890,118']}
            top="890,83 934,98 890,113 846,98"
          />
        </g>
        <text className="lab" x="890" y="176" {...l.contracts} />
        <text className="sub" x="890" y="195" {...l.enforces} />
      </g>
    </svg>
  )
}

function TallDiagram({ labels: l }: { labels: VerifyLabels }) {
  return (
    <svg
      className="sg sg-ag v"
      // Shifted 15 units so the drawing (stations at 24 to 116, labels to about 286) sits centred.
      viewBox="-15 0 340 560"
      aria-hidden="true"
      focusable="false"
      style={{ '--g': 'url(#r10gAgV)' } as CSSProperties}
    >
      <defs>
        <linearGradient id="r10gAgV" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="340" y2="560">
          {GRADIENT_STOPS}
        </linearGradient>
      </defs>
      {[
        ['M70,112 L70,158', 1],
        ['M70,242 L70,288', 2],
        ['M70,372 L70,428', 3],
      ].map(([d, s]) => (
        <Segment key={s} d={String(d)} s={Number(s)} />
      ))}
      <g className="sg-st" data-k="0">
        <polygon className="tp" points="70,40 96.1,55 70,70 43.9,55" />
        <polygon className="sd" points="43.9,55 70,70 70,100 43.9,85" />
        <polygon className="sd r" points="70,70 96.1,55 96.1,85 70,100" />
        <circle className="sg-node sg-core" cx="70" cy="55" r="3.2" />
        <text className="lab" x="132" y="68" textAnchor="start" {...l.agent} />
        <text className="sub" x="132" y="86" textAnchor="start" {...l.decides} />
      </g>
      <g className="sg-st" data-k="1">
        <g className="sg-lyr mini">
          <Slab
            sides={['24,208 70,224 70,230 24,214', '70,224 116,208 116,214 70,230']}
            top="70,192 116,208 70,224 24,208"
          />
        </g>
        <g className="sg-lyr mini up">
          <Slab
            sides={['24,186 70,202 70,208 24,192', '70,202 116,186 116,192 70,208']}
            top="70,170 116,186 70,202 24,186"
          />
        </g>
        <text className="glyph" x="70" y="190">
          &lt;/&gt;
        </text>
        <text className="lab" x="132" y="198" textAnchor="start" {...l.tool} />
        <text className="sub" x="132" y="216" textAnchor="start" {...l.submits} />
      </g>
      <g className="sg-st" data-k="2">
        <circle className="r21-orb-bg" cx="70" cy="330" r="30" />
        <VerifyOrb diagram="tall" />
        <circle className="ring" cx="70" cy="330" r="40" />
        <path className="tick" d="M61,331 L68,338 L81,322" />
        <text className="lab" x="132" y="328" textAnchor="start" {...l.oracle} />
        <text className="sub" x="132" y="346" textAnchor="start" {...l.checks} />
      </g>
      <g className="sg-st" data-k="3">
        <g className="sg-lyr mini">
          <Slab
            sides={['26,488 70,503 70,508 26,493', '70,503 114,488 114,493 70,508']}
            top="70,473 114,488 70,503 26,488"
          />
        </g>
        <g className="sg-lyr mini">
          <Slab
            sides={['26,472 70,487 70,492 26,477', '70,487 114,472 114,477 70,492']}
            top="70,457 114,472 70,487 26,472"
          />
        </g>
        <g className="sg-lyr mini up">
          <Slab
            sides={['26,456 70,471 70,476 26,461', '70,471 114,456 114,461 70,476']}
            top="70,441 114,456 70,471 26,456"
          />
        </g>
        <text className="lab" x="132" y="468" textAnchor="start" {...l.contracts} />
        <text className="sub" x="132" y="486" textAnchor="start" {...l.enforces} />
      </g>
    </svg>
  )
}

/** A link between two stations: the faint dotted track, and the gradient run the step lights. */
function Segment({ d, s }: { d: string; s: number }) {
  return (
    <>
      <path className="sg-seg-b" d={d} />
      <path className="sg-seg" pathLength={100} data-s={s} d={d} />
    </>
  )
}
