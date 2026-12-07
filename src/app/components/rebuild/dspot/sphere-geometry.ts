/**
 * The "Powered by Orbs L3" sphere (reference `rv-b.js`, `[data-rvb-sphere]`):
 * an icosahedron subdivided once onto the unit sphere (42 points, 120 edges),
 * turned about the vertical axis and tilted towards the reader, then projected
 * flat. Pure, so the server can draw the first frame and the client the rest.
 */

type Vec = [number, number, number]

const PHI = (1 + Math.sqrt(5)) / 2

const ICOSA_VERTICES: Vec[] = [
  [-1, PHI, 0],
  [1, PHI, 0],
  [-1, -PHI, 0],
  [1, -PHI, 0],
  [0, -1, PHI],
  [0, 1, PHI],
  [0, -1, -PHI],
  [0, 1, -PHI],
  [PHI, 0, -1],
  [PHI, 0, 1],
  [-PHI, 0, -1],
  [-PHI, 0, 1],
]

const ICOSA_FACES: [number, number, number][] = [
  [0, 11, 5],
  [0, 5, 1],
  [0, 1, 7],
  [0, 7, 10],
  [0, 10, 11],
  [1, 5, 9],
  [5, 11, 4],
  [11, 10, 2],
  [10, 7, 6],
  [7, 1, 8],
  [3, 9, 4],
  [3, 4, 2],
  [3, 2, 6],
  [3, 6, 8],
  [3, 8, 9],
  [4, 9, 5],
  [2, 4, 11],
  [6, 2, 10],
  [8, 6, 7],
  [9, 8, 1],
]

function normalize([x, y, z]: Vec): Vec {
  const l = Math.hypot(x, y, z)
  return [x / l, y / l, z / l]
}

/** Points and edges in the reference's order, which fixes the drawing order of the SVG. */
function build(): { points: Vec[]; edges: [number, number][] } {
  const points = ICOSA_VERTICES.map(normalize)
  const midpoints = new Map<string, number>()
  const mid = (a: number, b: number) => {
    const key = a < b ? `${a}_${b}` : `${b}_${a}`
    const known = midpoints.get(key)
    if (known !== undefined) return known
    const [pa, pb] = [points[a], points[b]]
    points.push(normalize([(pa[0] + pb[0]) / 2, (pa[1] + pb[1]) / 2, (pa[2] + pb[2]) / 2]))
    midpoints.set(key, points.length - 1)
    return points.length - 1
  }
  const seen = new Set<string>()
  const edges: [number, number][] = []
  for (const [f0, f1, f2] of ICOSA_FACES) {
    const a = mid(f0, f1)
    const b = mid(f1, f2)
    const c = mid(f2, f0)
    for (const t of [
      [f0, a, c],
      [f1, b, a],
      [f2, c, b],
      [a, b, c],
    ]) {
      for (const e of [
        [t[0], t[1]],
        [t[1], t[2]],
        [t[2], t[0]],
      ] as [number, number][]) {
        const key = `${Math.min(e[0], e[1])}_${Math.max(e[0], e[1])}`
        if (!seen.has(key)) {
          seen.add(key)
          edges.push(e)
        }
      }
    }
  }
  return { points, edges }
}

const { points: POINTS, edges: EDGES } = build()

export const SPHERE_EDGE_COUNT = EDGES.length
export const SPHERE_POINT_COUNT = POINTS.length

/** The turn the sphere starts at, in radians. */
export const SPHERE_START_ANGLE = 0.6
/** Radians per millisecond while it turns. */
export const SPHERE_SPEED = 12e-5
/** The longest step one frame may take (ms), so a stalled tab does not jump. */
export const SPHERE_MAX_STEP = 50

const R = 178
const CX = 230
const CY = 210
const TILT = 0.38

/** One edge's SVG attributes, as strings exactly as the reference sets them. */
export interface SphereLine {
  x1: string
  y1: string
  x2: string
  y2: string
  strokeOpacity: string
}

/** One point's SVG attributes. */
export interface SpherePoint {
  cx: string
  cy: string
  r: string
  opacity: string
}

/** The sphere turned to `angle`: edges (front ones brighter) and points (front ones larger). */
export function sphereFrame(angle: number): { lines: SphereLine[]; points: SpherePoint[] } {
  const ca = Math.cos(angle)
  const sa = Math.sin(angle)
  const ct = Math.cos(TILT)
  const st = Math.sin(TILT)
  const flat = POINTS.map(([px, py, pz]) => {
    const x = px * ca + pz * sa
    let z = -px * sa + pz * ca
    const y = py * ct - z * st
    z = py * st + z * ct
    return [CX + R * x, CY - R * y, z] as const
  })
  const lines = EDGES.map(([i, j]) => {
    const a = flat[i]
    const b = flat[j]
    const z = (a[2] + b[2]) / 2
    return {
      x1: a[0].toFixed(1),
      y1: a[1].toFixed(1),
      x2: b[0].toFixed(1),
      y2: b[1].toFixed(1),
      strokeOpacity: z > 0 ? (0.45 + z * 0.55).toFixed(2) : '.1',
    }
  })
  const points = flat.map(([x, y, z]) => ({
    cx: x.toFixed(1),
    cy: y.toFixed(1),
    r: z > 0.15 ? '3.2' : '1.3',
    opacity: z > 0.15 ? '.9' : '.25',
  }))
  return { lines, points }
}
