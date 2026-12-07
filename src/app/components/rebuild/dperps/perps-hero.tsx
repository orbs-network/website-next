'use client'

import { useEffect, useRef, type ReactNode } from 'react'
import { startPerpsHeroEngine, type PerpsHeroText } from './perps-hero-engine'

/** Below this width the screen switches to its compact (`c`) layout. */
const COMPACT_BELOW = 720

/**
 * The dPERPS hero's exchange screen. The server renders it finished and still;
 * this scales it to its box (always: the layout depends on it) and, unless the
 * reader prefers reduced motion, starts the engine on it.
 *
 * Scaling is the reference's `fit()`: the screen is laid out at 1200px wide (or
 * 640px in the compact layout) and shrunk with `--z`, so it reads as one
 * picture at any width instead of reflowing.
 */
export function PerpsHero({
  label,
  labelLang,
  text,
  children,
}: {
  label: string
  labelLang?: string
  text: PerpsHeroText
  children: ReactNode
}) {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const root = ref.current
    const fitEl = root?.querySelector<HTMLElement>('.ppx-fit')
    if (!root || !fitEl) return
    const fit = () => {
      const w = root.clientWidth
      const compact = w < COMPACT_BELOW
      root.setAttribute('data-m', compact ? 'c' : 'w')
      fitEl.style.setProperty('--z', Math.min(1, w / (compact ? 640 : 1200)).toFixed(4))
    }
    fit()
    const ro = new ResizeObserver(fit)
    ro.observe(root)
    return () => ro.disconnect()
  }, [])

  useEffect(() => {
    const root = ref.current
    if (!root || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    return startPerpsHeroEngine(root, text)
  }, [text])

  return (
    <div ref={ref} className="ppx" data-b="0" role="img" aria-label={label} lang={labelLang}>
      <div className="ppx-halo" aria-hidden="true" />
      <div className="ppx-fit" aria-hidden="true">
        {children}
      </div>
    </div>
  )
}
