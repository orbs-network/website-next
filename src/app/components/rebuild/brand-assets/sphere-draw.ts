import { icosphere } from '../sphere-geometry'

/**
 * The geodesic sphere at the centre of the Brand assets orbit, drawn on a
 * canvas as the reference's script draws it: the subdivided icosahedron,
 * turned about the vertical axis and tilted towards the reader, edges in the
 * brand gradient (brighter in front) and points in the text colour. Shared by
 * the worker that normally draws it and the main-thread fallback.
 */

const MESH = icosphere(true)
const TILT = 0.38

/** Where the turn starts (radians), how fast it goes (radians a second), and the longest step one frame may take (s). */
export const SPIN_START = 0.5
export const SPIN_SPEED = 0.12
export const MAX_STEP = 0.05

/** The text colour, if the page's could not be read. */
export const DEFAULT_FG = '#121214'

type Context2D = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D

/** Draws the sphere turned to `spin` into a `w` by `h` (CSS px) context already scaled for the screen. */
export function drawSphere(cx: Context2D, w: number, h: number, spin: number, fg: string) {
  const r = Math.min(w, h) * 0.4
  cx.clearRect(0, 0, w, h)
  const ca = Math.cos(spin)
  const sa = Math.sin(spin)
  const cp = Math.cos(TILT)
  const sp = Math.sin(TILT)
  const pts = MESH.points.map(([x, y, z]) => {
    const X = x * ca + z * sa
    let Z = -x * sa + z * ca
    const Y = y * cp - Z * sp
    Z = y * sp + Z * cp
    return [w / 2 + X * r, h / 2 - Y * r, Z] as const
  })
  const g = cx.createLinearGradient(w / 2 - 0.9 * r, h / 2 - 0.9 * r, w / 2 + 0.9 * r, h / 2 + 0.9 * r)
  g.addColorStop(0, '#da88de')
  g.addColorStop(0.5, '#5e75e8')
  g.addColorStop(1, '#23beca')
  cx.lineWidth = 1.2
  cx.lineCap = 'round'
  cx.strokeStyle = g
  for (const [a, b] of MESH.edges) {
    const z = (pts[a][2] + pts[b][2]) / 2
    cx.globalAlpha = z > 0 ? 0.45 + z * 0.55 : 0.1
    cx.beginPath()
    cx.moveTo(pts[a][0], pts[a][1])
    cx.lineTo(pts[b][0], pts[b][1])
    cx.stroke()
  }
  cx.fillStyle = fg
  for (const p of pts) {
    const front = p[2] > 0.15
    cx.globalAlpha = front ? 0.9 : 0.25
    cx.beginPath()
    cx.arc(p[0], p[1], front ? 2.5 : 1.1, 0, 6.3)
    cx.fill()
  }
  cx.globalAlpha = 1
}

/** What the page tells the worker drawing the sphere. */
export type SphereMessage =
  | { type: 'init'; canvas: OffscreenCanvas | HTMLCanvasElement; w: number; h: number; dpr: number; fg: string }
  | { type: 'size'; w: number; h: number; dpr: number }
  | { type: 'fg'; fg: string }
  | { type: 'run'; run: boolean }

/**
 * The drawing loop, wherever it runs: turns the sphere while `run` is set and
 * redraws one frame on any change while it is not (off screen, a hidden tab,
 * or reduced motion, where it never turns).
 */
export function sphereLoop(
  frame: (cb: (t: number) => void) => number,
  cancel: (id: number) => void
): (msg: SphereMessage) => void {
  let canvas: HTMLCanvasElement | OffscreenCanvas | null = null
  let cx: Context2D | null = null
  let w = 0
  let h = 0
  let fg = DEFAULT_FG
  let spin = SPIN_START
  let running = false
  let last = 0
  let id = 0

  const resize = (nw: number, nh: number, dpr: number) => {
    if (!canvas || !cx) return
    w = nw
    h = nh
    canvas.width = Math.round(w * dpr)
    canvas.height = Math.round(h * dpr)
    cx.setTransform(dpr, 0, 0, dpr, 0, 0)
  }
  const draw = () => {
    if (cx && w && h) drawSphere(cx, w, h, spin, fg)
  }
  const tick = (t: number) => {
    id = 0
    if (!running) return
    if (last) spin += Math.min(MAX_STEP, (t - last) / 1000) * SPIN_SPEED
    last = t
    draw()
    id = frame(tick)
  }

  return (msg) => {
    switch (msg.type) {
      case 'init':
        canvas = msg.canvas
        cx = canvas.getContext('2d') as Context2D | null
        fg = msg.fg
        resize(msg.w, msg.h, msg.dpr)
        break
      case 'size':
        resize(msg.w, msg.h, msg.dpr)
        break
      case 'fg':
        fg = msg.fg
        break
      case 'run':
        running = msg.run
        last = 0
        if (running && !id) id = frame(tick)
        if (!running && id) {
          cancel(id)
          id = 0
        }
        break
    }
    if (!running) draw()
  }
}
