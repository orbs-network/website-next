'use client'

import { useEffect, useRef } from 'react'
import { SPHERE_MAX_STEP, SPHERE_SPEED, SPHERE_START_ANGLE, sphereFrame } from './sphere-geometry'
import { watchVisible } from '../watch-visible'

const FIRST = sphereFrame(SPHERE_START_ANGLE)

/**
 * The turning wireframe sphere beside "Powered by Orbs L3". The first frame is
 * rendered with the page; after that it turns only while on screen and the tab
 * is visible, and never under `prefers-reduced-motion`. Frames write the SVG
 * attributes directly, as the reference does, rather than re-rendering 162
 * elements through React sixty times a second.
 */
export function DspotSphere() {
  const ref = useRef<SVGGElement>(null)

  useEffect(() => {
    const g = ref.current
    if (!g || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const lines = Array.from(g.querySelectorAll('line'))
    const dots = Array.from(g.querySelectorAll('circle'))
    let angle = SPHERE_START_ANGLE
    let visible = false
    let last = 0
    let raf = 0
    const draw = () => {
      const frame = sphereFrame(angle)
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
      if (last) angle += Math.min(t - last, SPHERE_MAX_STEP) * SPHERE_SPEED
      last = t
      draw()
      raf = requestAnimationFrame(tick)
    }
    const start = () => {
      if (!raf) raf = requestAnimationFrame(tick)
    }
    const stopWatching = watchVisible(g.ownerSVGElement ?? g, (v) => {
      visible = v
      if (v) start()
    })
    const onVisibility = () => {
      if (!document.hidden && visible) start()
    }
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      stopWatching()
      document.removeEventListener('visibilitychange', onVisibility)
      cancelAnimationFrame(raf)
    }
  }, [])

  return (
    <svg data-rvb-sphere="" viewBox="0 0 460 420" aria-hidden="true">
      <defs>
        <linearGradient id="rvbSGrad" x1="70" y1="50" x2="390" y2="370" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#da88de" />
          <stop offset=".5" stopColor="#5e75e8" />
          <stop offset="1" stopColor="#23beca" />
        </linearGradient>
      </defs>
      <circle className="orbit" cx="230" cy="210" r="196" />
      <line className="cross" x1="0" y1="210" x2="460" y2="210" />
      <line className="cross" x1="230" y1="0" x2="230" y2="420" />
      <g ref={ref} data-g="">
        {FIRST.lines.map((l, i) => (
          <line key={`e${i}`} className="e" x1={l.x1} y1={l.y1} x2={l.x2} y2={l.y2} strokeOpacity={l.strokeOpacity} />
        ))}
        {FIRST.points.map((p, i) => (
          <circle key={`v${i}`} className="v" cx={p.cx} cy={p.cy} r={p.r} opacity={p.opacity} />
        ))}
      </g>
    </svg>
  )
}
