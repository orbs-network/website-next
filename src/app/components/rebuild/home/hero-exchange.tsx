'use client'

import { useEffect, useRef, type ReactNode } from 'react'
import { startHeroEngine } from './hero-engine'

/**
 * The hero's animated trading screen. The server renders the whole screen,
 * finished and still; this starts the engine on it after hydration, unless the
 * reader prefers reduced motion, in which case the still frame is the design.
 *
 * `orderToast` is the catalog's "Long 20x, {size} BTC" with the placeholder
 * left in, filled each time the sample order fills.
 */
export function HeroExchange({ orderToast, children }: { orderToast: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = ref.current
    if (!el || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    return startHeroEngine(el, { orderToast })
  }, [orderToast])

  return (
    <div ref={ref} className="hxa" data-hxa="" data-b="0">
      {children}
    </div>
  )
}
