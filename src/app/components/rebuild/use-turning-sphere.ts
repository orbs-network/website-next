'use client'

import { useEffect, type RefObject } from 'react'
import { SPHERE_MAX_STEP, SPHERE_START_ANGLE, type SphereLine, type SpherePoint } from './sphere-geometry'
import { prefersReducedMotion } from './visible-loop'
import { watchVisible } from './watch-visible'

/**
 * Turns a server-drawn wireframe sphere: the `<line>`s and `<circle>`s inside
 * `ref`, in `frameAt`'s order. It turns only while its SVG is on screen
 * (`threshold` of it showing) and the tab is visible, and never under
 * `prefers-reduced-motion`. Frames write the SVG attributes directly, as the
 * reference does, rather than re-rendering every element through React sixty
 * times a second.
 */
export function useTurningSphere(
  ref: RefObject<SVGGElement | null>,
  frameAt: (angle: number) => { lines: SphereLine[]; points: SpherePoint[] },
  speed: number,
  threshold?: number
) {
  useEffect(() => {
    const g = ref.current
    if (!g || prefersReducedMotion()) return
    const lines = Array.from(g.querySelectorAll('line'))
    const dots = Array.from(g.querySelectorAll('circle'))
    let angle = SPHERE_START_ANGLE
    let visible = false
    let last = 0
    let raf = 0
    const draw = () => {
      const frame = frameAt(angle)
      frame.lines.forEach((l, i) => {
        const el = lines[i]
        el.setAttribute('x1', l.x1)
        el.setAttribute('y1', l.y1)
        el.setAttribute('x2', l.x2)
        el.setAttribute('y2', l.y2)
        el.setAttribute('stroke-opacity', l.strokeOpacity)
      })
      frame.points.forEach((p, i) => {
        const el = dots[i]
        el.setAttribute('cx', p.cx)
        el.setAttribute('cy', p.cy)
        el.setAttribute('r', p.r)
        el.setAttribute('opacity', p.opacity)
      })
    }
    const tick = (t: number) => {
      raf = 0
      if (!visible || document.hidden) {
        last = 0
        return
      }
      if (last) angle += Math.min(t - last, SPHERE_MAX_STEP) * speed
      last = t
      draw()
      raf = requestAnimationFrame(tick)
    }
    const start = () => {
      if (!raf) raf = requestAnimationFrame(tick)
    }
    const stopWatching = watchVisible(
      g.ownerSVGElement ?? g,
      (v) => {
        visible = v
        if (v) start()
      },
      threshold
    )
    const onVisibility = () => {
      if (!document.hidden && visible) start()
    }
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      stopWatching()
      document.removeEventListener('visibilitychange', onVisibility)
      cancelAnimationFrame(raf)
    }
  }, [ref, frameAt, speed, threshold])
}
