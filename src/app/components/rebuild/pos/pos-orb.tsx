'use client'

import { useRef } from 'react'
import { icosphere, projectSphere, SPHERE_SPEED, SPHERE_START_ANGLE, type SphereView } from '../sphere-geometry'
import { useTurningSphere } from '../use-turning-sphere'

const MESH = icosphere(true)
/** The reference `r21d.js` draws this sphere with 2.4px points, 45% of that behind. */
const VIEW: SphereView = { cx: 220, cy: 208, r: 40, nearDot: '2.4', farDot: '1.08', farEdge: '.14' }

/** The L3 sphere's frame at `angle`. */
export const posOrbFrame = (angle: number) => projectSphere(MESH, VIEW, angle)

/**
 * The turning Orbs L3 sphere at the centre of the committee ring (reference
 * `r21d.js`, `[data-r21-geo="220,208,40,2"]`): a subdivided icosahedron
 * wireframe, drawn with the page and turned while the ring is on screen (5% of
 * it, the reference threshold) and the tab is visible. Never under
 * `prefers-reduced-motion`.
 */
export function PosOrb() {
  const ref = useRef<SVGGElement>(null)
  useTurningSphere(ref, posOrbFrame, SPHERE_SPEED, 0.05)
  const first = posOrbFrame(SPHERE_START_ANGLE)
  return (
    <g ref={ref} className="r21-geo" data-r21-geo={`${VIEW.cx},${VIEW.cy},${VIEW.r},2`}>
      {first.lines.map((l, i) => (
        <line key={`e${i}`} className="e" x1={l.x1} y1={l.y1} x2={l.x2} y2={l.y2} strokeOpacity={l.strokeOpacity} />
      ))}
      {first.points.map((p, i) => (
        <circle key={`v${i}`} className="v" cx={p.cx} cy={p.cy} r={p.r} opacity={p.opacity} />
      ))}
    </g>
  )
}
