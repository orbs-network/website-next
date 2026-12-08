import { useEffect, type RefObject } from 'react'
import { watchVisible } from './watch-visible'

/** One step of a loop: `run` fires `t` ms after the loop (re)starts. */
export interface LoopStep {
  t: number
  run: () => void
}

/**
 * Plays `steps` on `el` and starts them again every `total` ms while 15% of it
 * is on screen and the tab is visible; when it has gone, the loop waits and
 * restarts once it is back (reference `rv-b.js`, `loop`). Returns the cleanup.
 *
 * Callers check `prefers-reduced-motion` themselves: the reference skips these
 * loops entirely under it, leaving the server-rendered state.
 */
export function visibleLoop(el: Element, total: number, steps: readonly LoopStep[]): () => void {
  let visible = false
  let running = false
  let timers: ReturnType<typeof setTimeout>[] = []
  const run = () => {
    timers.forEach(clearTimeout)
    running = true
    timers = steps.map((s) => setTimeout(s.run, s.t))
    timers.push(
      setTimeout(() => {
        if (visible && !document.hidden) run()
        else running = false
      }, total)
    )
  }
  const stopWatching = watchVisible(el, (v) => {
    visible = v
    if (v && !running) run()
  })
  const onVisibility = () => {
    if (!document.hidden && visible && !running) run()
  }
  document.addEventListener('visibilitychange', onVisibility)
  return () => {
    stopWatching()
    document.removeEventListener('visibilitychange', onVisibility)
    timers.forEach(clearTimeout)
  }
}

export const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

/** The class each step toggles on the item whose turn it is, and on its `[data-q]` label. */
export const CYCLE_ON = 'on'
export const CYCLE_LABEL_ON = 'best'

/**
 * Advances a cycle by one: the `step`-th item (wrapping) takes `on` and the
 * matching `[data-q]` label takes `best`; the rest lose them.
 */
export function cycleStep(root: Element, items: string, step: number) {
  const els = root.querySelectorAll(items)
  if (!els.length) return
  const k = step % els.length
  els.forEach((el, i) => el.classList.toggle(CYCLE_ON, i === k))
  root.querySelectorAll('[data-q]').forEach((el, i) => el.classList.toggle(CYCLE_LABEL_ON, i === k))
}

/**
 * Steps the parts of `ref` matching `items` in turn every `ms` (reference
 * `rv-b.js`, `[data-rvb-cycle]`), on the visible loop above; never under
 * `prefers-reduced-motion`. The server renders the first state. The parts are
 * server-rendered and never re-render, so the classes are written to the DOM
 * directly, as the reference does.
 */
export function useCycle(ref: RefObject<Element | null>, items: string, ms: number) {
  useEffect(() => {
    const root = ref.current
    if (!root || prefersReducedMotion()) return
    let step = 0
    return visibleLoop(root, ms, [{ t: 0, run: () => cycleStep(root, items, step++) }])
  }, [ref, items, ms])
}
