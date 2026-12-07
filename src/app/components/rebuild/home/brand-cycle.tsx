'use client'

import { useEffect, useRef, useState, type ReactNode } from 'react'

/** How long each brand colour stays up. */
export const BRAND_CYCLE_MS = 2400

/**
 * The "Fully white labeled" card's little exchange, cycling through four brand
 * colours (SPEC RB-05; reference `[data-brand-cycle]`). Only `data-b` changes;
 * the colours are in home.css. Cycles while a quarter of it is on screen, and
 * never under `prefers-reduced-motion`.
 */
export function BrandCycle({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  const [b, setB] = useState(0)
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const io = new IntersectionObserver((es) => es.forEach((e) => setVisible(e.isIntersecting)), { threshold: 0.25 })
    io.observe(el)
    return () => io.disconnect()
  }, [])

  useEffect(() => {
    if (!visible || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const t = setTimeout(() => setB((n) => (n + 1) % 4), BRAND_CYCLE_MS)
    return () => clearTimeout(t)
  }, [b, visible])

  return (
    <div ref={ref} className="wv wv-brand" data-brand-cycle="" data-b={String(b)} aria-hidden="true">
      {children}
    </div>
  )
}
