/** The hexagon's outline and spokes: [x1, y1, x2, y2, faint]. */
const LINES: readonly [number, number, number, number, boolean][] = [
  [210, 48, 359, 134, false],
  [359, 134, 359, 306, false],
  [359, 306, 210, 392, false],
  [210, 392, 61, 306, false],
  [61, 306, 61, 134, false],
  [61, 134, 210, 48, false],
  [210, 220, 210, 48, false],
  [210, 220, 359, 134, true],
  [210, 220, 359, 306, false],
  [210, 220, 210, 392, true],
  [210, 220, 61, 306, false],
  [210, 220, 61, 134, true],
]

/** The corners (r 3.5), then the points along the spokes (r 3). */
const NODES: readonly [number, number, number][] = [
  [210, 48, 3.5],
  [359, 134, 3.5],
  [359, 306, 3.5],
  [210, 392, 3.5],
  [61, 306, 3.5],
  [61, 134, 3.5],
  [210, 148, 3],
  [210, 292, 3],
  [148, 256, 3],
  [272, 256, 3],
]

/** The dots travelling to and from the centre: their path and where in the 3.2s cycle each starts. */
const MOVERS: readonly { path: string; begin: string }[] = [
  { path: 'M61,134 L210,220', begin: '0s' },
  { path: 'M359,134 L210,220', begin: '-2.1s' },
  { path: 'M210,220 L210,392', begin: '-1s' },
]

/**
 * The hero's network (reference `execution-services.html`, `.rvb-hero-art`):
 * a hexagon of nodes around the Orbs mark, with dots running along three
 * spokes. The dots are SVG animations (SMIL), so they need no script; the
 * stylesheet hides them under `prefers-reduced-motion`, as the reference's
 * does. Decorative: its wrapper is `aria-hidden`.
 */
export function EsHeroArt() {
  return (
    <svg viewBox="0 0 420 440">
      <defs>
        <linearGradient id="rvbGrad" x1="0" y1="0" x2="420" y2="440" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#da88de" />
          <stop offset=".5" stopColor="#5e75e8" />
          <stop offset="1" stopColor="#80c6eb" />
        </linearGradient>
      </defs>
      {LINES.map(([x1, y1, x2, y2, faint], i) =>
        faint ? (
          <line key={i} className="rvb-art-faint" x1={x1} y1={y1} x2={x2} y2={y2} strokeDasharray="3 5" />
        ) : (
          <line key={i} className="rvb-art-line" x1={x1} y1={y1} x2={x2} y2={y2} />
        )
      )}
      {NODES.map(([cx, cy, r], i) => (
        <circle key={i} className="rvb-node" cx={cx} cy={cy} r={r} />
      ))}
      {MOVERS.map((m) => (
        <circle key={m.path} className="rvb-moving" cx="0" cy="0" r="4" fill="#5e75e8" opacity="0">
          <animateMotion dur="3.2s" begin={m.begin} repeatCount="indefinite" path={m.path} />
          <animate
            attributeName="opacity"
            values="0;1;1;0"
            keyTimes="0;.15;.8;1"
            dur="3.2s"
            begin={m.begin}
            repeatCount="indefinite"
          />
        </circle>
      ))}
      <circle cx="210" cy="220" r="34" fill="var(--rb-bg)" stroke="var(--rb-line-2)" />
      <image href="/rebuild/brand/orbs-mark.svg" x="188" y="198" width="44" height="44" />
    </svg>
  )
}
