'use client'

import { useEffect, useRef, type ReactNode } from 'react'
import { watchVisible } from './watch-visible'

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
 * An illustration that steps through its parts (reference `rv-b.js`,
 * `[data-rvb-cycle]`): the hero's four layers, the Swap Aggregator's routes.
 * The server renders the first state; this steps every `ms` while 15% of it is
 * on screen and the tab is visible, picking up where it left off when it comes
 * back into view, and never under `prefers-reduced-motion`.
 *
 * The children are server-rendered and never re-render, so the class changes
 * are written to the DOM directly, as the reference does.
 */
export function CycleSvg({
  items,
  ms,
  viewBox,
  hidden,
  children,
}: {
  /** Selector for the parts that take turns. */
  items: string
  ms: number
  viewBox: string
  /** `aria-hidden` on the SVG itself (the hero's is hidden by its wrapper instead). */
  hidden?: boolean
  children: ReactNode
}) {
  const ref = useRef<SVGSVGElement>(null)

  useEffect(() => {
    const svg = ref.current
    if (!svg || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let visible = false
    let timer: ReturnType<typeof setTimeout> | undefined
    let step = 0
    const run = () => {
      cycleStep(svg, items, step++)
      timer = setTimeout(() => {
        timer = undefined
        if (visible && !document.hidden) run()
      }, ms)
    }
    const stopWatching = watchVisible(svg, (v) => {
      visible = v
      if (v && !timer) run()
    })
    const onVisibility = () => {
      if (!document.hidden && visible && !timer) run()
    }
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      stopWatching()
      document.removeEventListener('visibilitychange', onVisibility)
      clearTimeout(timer)
    }
  }, [items, ms])

  return (
    <svg ref={ref} viewBox={viewBox} aria-hidden={hidden ? 'true' : undefined}>
      {children}
    </svg>
  )
}
