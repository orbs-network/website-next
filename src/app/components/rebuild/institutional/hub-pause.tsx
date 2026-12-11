'use client'

import { useEffect, useRef, type ReactNode } from 'react'
import { watchVisible } from '../watch-visible'

/** How much of the drawing must show for it to count as on screen (reference `r13.js`). */
export const HUB_THRESHOLD = 0.05

/**
 * The hero's routing mesh, whose CSS animation stops (`r13-off`) while it is
 * off screen or the tab is hidden, as the reference's `r13.js` does for
 * `[data-r13-anim]`. Server-rendered running; reduced motion is the CSS's.
 */
export function HubPause({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    let seen = true
    const sync = () => el.classList.toggle('r13-off', document.hidden || !seen)
    const stopWatching = watchVisible(
      el,
      (visible) => {
        seen = visible
        sync()
      },
      HUB_THRESHOLD
    )
    document.addEventListener('visibilitychange', sync)
    return () => {
      stopWatching()
      document.removeEventListener('visibilitychange', sync)
      el.classList.remove('r13-off')
    }
  }, [])

  return (
    <div ref={ref} className="r13-arch r21-ihub" data-r13-anim="" data-pauses-itself="" aria-hidden="true">
      {children}
    </div>
  )
}
