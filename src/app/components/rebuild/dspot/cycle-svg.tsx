'use client'

import { useRef, type ReactNode } from 'react'
import { useCycle } from '../visible-loop'

/**
 * An illustration that steps through its parts (reference `rv-b.js`,
 * `[data-rvb-cycle]`): the hero's four layers, the Swap Aggregator's routes.
 * The server renders the first state; `useCycle` steps it every `ms` while 15%
 * of it is on screen and the tab is visible, picking up where it left off when
 * it comes back into view, and never under `prefers-reduced-motion`.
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
  useCycle(ref, items, ms)
  return (
    <svg ref={ref} viewBox={viewBox} aria-hidden={hidden ? 'true' : undefined}>
      {children}
    </svg>
  )
}
