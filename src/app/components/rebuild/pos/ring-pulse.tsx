'use client'

import { useEffect, useRef, type ReactNode } from 'react'
import { prefersReducedMotion } from '../visible-loop'
import { watchVisible } from '../watch-visible'
import { RING_STEP, RING_TICK_MS } from './pos-model'

/** The share of the ring that must show before it starts (reference `inner.js`). */
const THRESHOLD = 0.25

/**
 * The committee ring in the hero, its Guardians lighting and going out one
 * every `RING_TICK_MS`, stepping `RING_STEP` round the ring each time, as the
 * reference's `inner.js` does for `[data-ip-ring]`.
 *
 * The drawing is server-rendered with every third Guardian lit and never
 * re-renders, so the classes are written to the DOM directly, as the reference
 * does. Ticks are skipped while the ring is hovered (the reference's pause),
 * off screen, or in a hidden tab. Under reduced motion every Guardian is lit
 * and nothing moves, which is what the reference shows too. The ring is one
 * `role="img"` with a label, so nothing inside it is announced.
 */
export function RingPulse({ label, lang, children }: { label: string; lang?: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const guardians = Array.from(el.querySelectorAll('.g'))
    if (!guardians.length) return
    if (prefersReducedMotion()) {
      guardians.forEach((g) => g.classList.add('on'))
      return
    }
    let visible = false
    let hovered = false
    let k = 0
    const onEnter = () => (hovered = true)
    const onLeave = () => (hovered = false)
    el.addEventListener('mouseenter', onEnter)
    el.addEventListener('mouseleave', onLeave)
    const stopWatching = watchVisible(el, (v) => (visible = v), THRESHOLD)
    const timer = window.setInterval(() => {
      if (!visible || hovered || document.hidden) return
      guardians[k % guardians.length].classList.toggle('on')
      k += RING_STEP
    }, RING_TICK_MS)
    return () => {
      stopWatching()
      window.clearInterval(timer)
      el.removeEventListener('mouseenter', onEnter)
      el.removeEventListener('mouseleave', onLeave)
    }
  }, [])

  return (
    <div ref={ref} className="ip-ring" data-ip-ring="" role="img" aria-label={label} lang={lang}>
      {children}
    </div>
  )
}
