'use client'

import { useRef, type ReactNode } from 'react'
import { useCycle } from '../visible-loop'

/** How long each language stays lit (the reference's `data-ms`). */
export const LANG_CYCLE_MS = 2400

/**
 * The Orbs VM example's languages, lit in turn (reference `rv-b.js`,
 * `[data-rvb-cycle="span"]`). The server lights the first.
 */
export function LangCycle({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  useCycle(ref, 'span', LANG_CYCLE_MS)
  return (
    <div ref={ref} className="rvb-lang" data-rvb-cycle="span" data-ms={LANG_CYCLE_MS}>
      {children}
    </div>
  )
}
