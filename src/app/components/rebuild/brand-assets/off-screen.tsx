'use client'

import { useEffect, useRef, type ReactNode, type RefObject } from 'react'
import { watchVisible } from '../watch-visible'

/**
 * Keeps `onChange` told whether `ref` is worth animating: some of it on screen
 * and the tab visible. Returns nothing; cleans up with the component.
 */
export function useOnScreen(ref: RefObject<Element | null>, onChange: (on: boolean) => void) {
  useEffect(() => {
    const el = ref.current
    if (!el) return
    let visible = false
    const update = () => onChange(visible && !document.hidden)
    const stop = watchVisible(
      el,
      (v) => {
        visible = v
        update()
      },
      0
    )
    document.addEventListener('visibilitychange', update)
    return () => {
      stop()
      document.removeEventListener('visibilitychange', update)
    }
  }, [ref, onChange])
}

/** Marks `el` `is-off` while it is not on screen; brand-assets.css pauses its animations then. */
export const toggleOff = (el: Element | null, on: boolean) => el?.classList.toggle('is-off', !on)

/**
 * A block whose CSS animations stop while it is off screen (`.is-off`), for
 * the gradient bars. The class is written to the DOM directly: the children
 * are server-rendered and nothing here needs a re-render.
 */
export function OffScreenDiv({ className, children }: { className: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  useOnScreen(ref, (on) => toggleOff(ref.current, on))
  return (
    <div ref={ref} className={className} data-pauses-itself="">
      {children}
    </div>
  )
}
