/**
 * The Venues hero's bow tie: order routes from the left converging on one
 * venue in the middle and fanning out to the right. Redrawn inline from
 * `public/marketing/venues/hero.svg` (which stays, as the page's share image)
 * on a viewBox cropped to the art: the export's vertical guide ran 616 units
 * for a 252-unit figure, which is where the old page's blank band under the
 * diagram came from.
 *
 * Inline rather than an `<img>` so one drawing serves both themes from the
 * page's tokens, its strokes stay one pixel at any width
 * (`vector-effect: non-scaling-stroke`), and it can move: four blue packets
 * travel the existing edges, each into the venue and out along another route,
 * one arriving every 1.8s as the venue's ring pulses. Transform and opacity
 * only (SPEC RB-27), still under reduced motion, and paused off screen by
 * `PauseLoopsOffScreen` in the root shell. Rules in venues.css (`.vb`).
 */

const C = { x: 327, y: 170 }

/** Each wing: the x of its upright, and its half height. */
const WINGS = [
  { x: 51, h: 116 },
  { x: 165, h: 66 },
  { x: 491, h: 70 },
  { x: 613, h: 124 },
] as const

/** Where the dashed drop under each upright ends. */
const DROP_TO = 314

export function VenuesBowtie() {
  return (
    <div className="vb">
      <svg viewBox="0 0 654 340" aria-hidden="true" focusable="false">
        <defs>
          <linearGradient id="rbv-wing" x1="0" y1="1" x2="0" y2="0">
            <stop offset="0" className="g1" />
            <stop offset="0.47" className="g2" />
            <stop offset="1" className="g3" />
          </linearGradient>
        </defs>
        <line className="ax" x1="4" y1={C.y} x2="650" y2={C.y} />
        <line className="ax ax-v" x1={C.x} y1="8" x2={C.x} y2="332" />
        {WINGS.map(({ x, h }) => (
          <g key={x}>
            <line className="drop" x1={x} y1={C.y - h} x2={x} y2={DROP_TO} />
            <path className="wing" d={`M${x} ${C.y - h}L${C.x} ${C.y}L${x} ${C.y + h}Z`} />
            {[C.y - h, C.y, C.y + h].map((y) => (
              <circle key={y} className="nd" cx={x} cy={y} r="3.2" />
            ))}
          </g>
        ))}
        <circle className="nd" cx={C.x} cy={C.y - 56} r="2.4" />
        <circle className="nd" cx={C.x} cy={C.y + 48} r="2.4" />
        {['a', 'b', 'c', 'd'].map((id) => (
          <circle key={id} className={`pk pk-${id}`} cx="0" cy="0" r="4" />
        ))}
        <circle className="ring" cx={C.x} cy={C.y} r="8" />
        <circle className="hub" cx={C.x} cy={C.y} r="8" />
      </svg>
    </div>
  )
}
