'use client'

import { useEffect, useRef, type ReactNode } from 'react'
import { watchVisible } from '../watch-visible'

/** The class that pauses every CSS animation inside the section (home.css). */
export const OFF_SCREEN_CLASS = 'rbh-off'

/**
 * A home-page section whose CSS loops stop while none of it is on screen or
 * the tab is hidden, and pick up where they left off when it is back. Not in
 * the reference, whose loops run for the life of the page: a loop the
 * compositor cannot run alone costs a main-thread frame every vsync even out
 * of view, and the header menu waits behind those frames (RB-27).
 *
 * Server-rendered running, so the section looks the same before script.
 * Reduced motion is the CSS's: those loops never start.
 */
export function PauseOffScreen({ className, id, children }: { className: string; id?: string; children: ReactNode }) {
  const ref = useRef<HTMLElement>(null)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    let seen = true
    const sync = () => el.classList.toggle(OFF_SCREEN_CLASS, document.hidden || !seen)
    const stopWatching = watchVisible(
      el,
      (visible) => {
        seen = visible
        sync()
      },
      0
    )
    document.addEventListener('visibilitychange', sync)
    return () => {
      stopWatching()
      document.removeEventListener('visibilitychange', sync)
      el.classList.remove(OFF_SCREEN_CLASS)
    }
  }, [])

  return (
    <section ref={ref} className={className} id={id}>
      {children}
    </section>
  )
}
