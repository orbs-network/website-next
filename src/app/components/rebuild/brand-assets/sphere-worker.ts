/**
 * Draws the Brand assets sphere off the main thread, on the canvas the page
 * hands over (`transferControlToOffscreen`), so its sixty frames a second cost
 * the page's own thread nothing. Typed by hand: the DOM and WebWorker libs
 * cannot share one tsconfig.
 */
import { sphereLoop, type SphereMessage } from './sphere-draw'

type WorkerScope = {
  onmessage: ((e: MessageEvent<SphereMessage>) => void) | null
  requestAnimationFrame?: (cb: (t: number) => void) => number
  cancelAnimationFrame?: (id: number) => void
}

const scope = self as unknown as WorkerScope

// `requestAnimationFrame` in workers is recent; a timer at 60Hz stands in.
const frame = scope.requestAnimationFrame
  ? scope.requestAnimationFrame.bind(scope)
  : (cb: (t: number) => void) => setTimeout(() => cb(performance.now()), 16) as unknown as number
const cancel = scope.cancelAnimationFrame ? scope.cancelAnimationFrame.bind(scope) : (id: number) => clearTimeout(id)

const handle = sphereLoop(frame, cancel)
scope.onmessage = (e) => handle(e.data)
