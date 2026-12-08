'use client'

import { useEffect, useRef, type ReactNode } from 'react'
import { prefersReducedMotion, visibleLoop } from '../visible-loop'

/** The words the run writes as it goes (the reference's `ORBS_T` strings, from the shared catalog). */
export interface LambdaScript {
  ready: string
  running: string
  waiting: string
  received: string
  runningFunction: string
  completed: string
}

/** One moment of the run. -1 means no tile or no code line lit. */
export interface LambdaFrame {
  t: number
  status?: 'idle' | 'run'
  tile?: number
  line?: number
  dots: number
  /** What the run line says from here; `completed` is written with its check mark. */
  says?: Exclude<keyof LambdaScript, 'ready' | 'running'>
}

/** A run lasts this long, then starts again if the panel is still on screen. */
export const LAMBDA_LOOP_MS = 7800

/** The reference `rv-b.js` `[data-rvb-lambda]` timeline, step for step. */
export const LAMBDA_FRAMES: readonly LambdaFrame[] = [
  { t: 0, status: 'idle', tile: -1, line: -1, dots: 0, says: 'waiting' },
  { t: 1000, tile: 0, dots: 1, says: 'received' },
  { t: 2000, status: 'run', tile: 1, line: 0, dots: 2, says: 'runningFunction' },
  { t: 2700, line: 1, dots: 3 },
  { t: 3400, line: 2, dots: 4 },
  { t: 4200, status: 'idle', tile: -1, line: -1, dots: 5, says: 'completed' },
]

const lightOnly = (els: NodeListOf<Element>, k: number) => els.forEach((el, i) => el.classList.toggle('on', i === k))

/** Writes one frame into the panel's server-rendered markup. */
export function applyLambdaFrame(root: Element, frame: LambdaFrame, script: LambdaScript) {
  const status = root.querySelector('[data-st]')
  if (frame.status && status) {
    status.textContent = frame.status === 'run' ? script.running : script.ready
    status.setAttribute('data-s', frame.status)
  }
  if (frame.tile !== undefined) lightOnly(root.querySelectorAll('.rvb-tile'), frame.tile)
  if (frame.line !== undefined) lightOnly(root.querySelectorAll('.rvb-code .ln'), frame.line)
  root.querySelectorAll('.rvb-dots i').forEach((dot, i) => dot.classList.toggle('on', i < frame.dots))
  const line = root.querySelector('[data-run]')
  if (frame.says && line) {
    if (frame.says === 'completed') {
      const check = document.createElement('b')
      check.textContent = '✓'
      line.replaceChildren(check, script.completed)
    } else line.textContent = script[frame.says]
  }
}

/**
 * The Orbs Lambda example (reference `rv-b.js`, `[data-rvb-lambda]`): an
 * onchain event lights the trigger, the function runs line by line, and the
 * run completes, every 7.8s while the panel is on screen. Never under
 * `prefers-reduced-motion`.
 *
 * The server renders the finished run, as the reference markup is; the panel
 * is a picture (`role="img"`) with its own accessible name, so the moving
 * words are not announced. The children never re-render, so the frames are
 * written to the DOM directly, as the reference does.
 */
export function LambdaRun({
  label,
  lang,
  script,
  children,
}: {
  label: string
  lang?: 'en'
  script: LambdaScript
  children: ReactNode
}) {
  const ref = useRef<HTMLDivElement>(null)
  const { ready, running, waiting, received, runningFunction, completed } = script

  useEffect(() => {
    const root = ref.current
    if (!root || prefersReducedMotion()) return
    const words = { ready, running, waiting, received, runningFunction, completed }
    return visibleLoop(
      root,
      LAMBDA_LOOP_MS,
      LAMBDA_FRAMES.map((frame) => ({ t: frame.t, run: () => applyLambdaFrame(root, frame, words) }))
    )
  }, [ready, running, waiting, received, runningFunction, completed])

  return (
    <div ref={ref} className="rvb-app" data-rvb-lambda="" role="img" aria-label={label} lang={lang}>
      {children}
    </div>
  )
}
