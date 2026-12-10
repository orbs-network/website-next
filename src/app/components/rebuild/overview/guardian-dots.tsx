'use client'

import { useEffect, useRef, useState } from 'react'
import { watchVisible } from '../watch-visible'
import { GUARD_DOTS, GUARD_LIT, GUARD_STEP, GUARD_TICK_MS } from './overview-model'

const initial = () => Array.from({ length: GUARD_DOTS }, (_, i) => GUARD_LIT(i))

/**
 * The Guardians strip in the network map: a row of dots, one lighting or
 * going out every `GUARD_TICK_MS`, stepping `GUARD_STEP` dots round the strip
 * each time, as the reference's `rv-c.js` does for `[data-rvc-guard]`.
 *
 * Server-rendered with every fourth dot lit. Under reduced motion it never
 * starts; ticks are skipped while the tab is hidden, as in the reference, and
 * while the strip is off screen, which the reference does not check but
 * nobody can see. The map is one `role="img"` with a label, so the dots are
 * not announced.
 */
export function GuardianDots() {
  const ref = useRef<HTMLSpanElement>(null)
  const [lit, setLit] = useState(initial)

  useEffect(() => {
    const el = ref.current
    if (!el || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let visible = true
    let k = 0
    const stopWatching = watchVisible(el, (v) => (visible = v), 0)
    const timer = window.setInterval(() => {
      if (!visible || document.hidden) return
      const at = k % GUARD_DOTS
      k += GUARD_STEP
      setLit((prev) => prev.map((on, i) => (i === at ? !on : on)))
    }, GUARD_TICK_MS)
    return () => {
      stopWatching()
      window.clearInterval(timer)
    }
  }, [])

  return (
    <span ref={ref} className="gd">
      {lit.map((on, i) => (
        <i key={i} className={on ? 'on' : undefined} />
      ))}
    </span>
  )
}
