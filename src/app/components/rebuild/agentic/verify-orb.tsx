'use client'

import { useRef } from 'react'
import { icosphere, projectSphere, SPHERE_START_ANGLE, type SphereView } from '../sphere-geometry'
import { useTurningSphere } from '../use-turning-sphere'

/** Radians per millisecond (the reference's `data-speed`). */
export const ORB_SPEED = 0.00016

const MESH = icosphere(false)
/** The reference `r21d.js` draws a sphere this small with 1.6px points, 45% of that behind. */
const DOTS = { r: 29, nearDot: '1.6', farDot: '0.72', farEdge: '.14' } as const

const VIEWS: Record<'wide' | 'tall', SphereView> = {
  wide: { cx: 640, cy: 112, ...DOTS },
  tall: { cx: 70, cy: 330, ...DOTS },
}

const FRAMES = {
  wide: (angle: number) => projectSphere(MESH, VIEWS.wide, angle),
  tall: (angle: number) => projectSphere(MESH, VIEWS.tall, angle),
}

/** The orb's frame at `angle`, in the wide (desktop) or tall (phone) diagram. */
export const orbFrame = (diagram: 'wide' | 'tall', angle: number) => FRAMES[diagram](angle)

/**
 * The cosigned oracle's turning orb inside the verification diagram
 * (reference `r21d.js`, `[data-r21-geo]`): an icosahedron wireframe, drawn
 * with the page and turned while its diagram is on screen (5% of it, the
 * reference threshold). Never under `prefers-reduced-motion`.
 */
export function VerifyOrb({ diagram }: { diagram: 'wide' | 'tall' }) {
  const ref = useRef<SVGGElement>(null)
  useTurningSphere(ref, FRAMES[diagram], ORB_SPEED, 0.05)
  const first = FRAMES[diagram](SPHERE_START_ANGLE)
  const { cx, cy, r } = VIEWS[diagram]
  return (
    <g ref={ref} className="r21-geo" data-r21-geo={`${cx},${cy},${r},1`}>
      {first.lines.map((l, i) => (
        <line key={`e${i}`} className="e" x1={l.x1} y1={l.y1} x2={l.x2} y2={l.y2} strokeOpacity={l.strokeOpacity} />
      ))}
      {first.points.map((p, i) => (
        <circle key={`v${i}`} className="v" cx={p.cx} cy={p.cy} r={p.r} opacity={p.opacity} />
      ))}
    </g>
  )
}
