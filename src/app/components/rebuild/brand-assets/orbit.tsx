'use client'

/* eslint-disable @next/next/no-img-element -- partner logos are SVG; next/image does not optimise SVG. */

import { useEffect, useRef, type CSSProperties } from 'react'
import { prefersReducedMotion } from '../visible-loop'
import { ORBIT_DOTS, ORBIT_RINGS, PARTNER_DIR, turnSeconds } from './brand-model'
import type { Words } from './brand-root'
import { toggleOff, useOnScreen } from './off-screen'
import { DEFAULT_FG, sphereLoop, type SphereMessage } from './sphere-draw'

const vars = (v: Record<string, string | number>) => v as CSSProperties
const pct = (r: number) => `${+(r * 200).toFixed(3)}%`

/**
 * The hero's orbit: partner logos on three rings round the Orbs sphere, with
 * two dots riding the outer rings (reference script, `#sys`).
 *
 * The reference's script wrote every transform each frame. Here the rings turn
 * with CSS keyframes (brand-assets.css), which the compositor runs without the
 * main thread, and the sphere is drawn in a worker (`sphere-worker.ts`) on a
 * canvas handed over to it; where a browser cannot hand a canvas over, the
 * same drawing runs here instead. Everything stops while the orbit is off
 * screen or the tab is hidden, and nothing turns under reduced motion.
 *
 * The canvas is created in the effect rather than rendered: a canvas can be
 * handed to a worker once, and a remounted effect needs a fresh one.
 */
export function Orbit({ label }: { label: Words }) {
  const sysRef = useRef<HTMLDivElement>(null)
  const coreRef = useRef<HTMLDivElement>(null)
  const postRef = useRef<((m: SphereMessage) => void) | null>(null)
  const reduceRef = useRef(false)
  const onRef = useRef(false)

  useOnScreen(sysRef, (on) => {
    onRef.current = on
    toggleOff(sysRef.current, on)
    postRef.current?.({ type: 'run', run: on && !reduceRef.current })
  })

  useEffect(() => {
    const sys = sysRef.current
    const core = coreRef.current
    if (!sys || !core) return
    reduceRef.current = prefersReducedMotion()
    const canvas = document.createElement('canvas')
    canvas.className = 'core-orb'
    canvas.setAttribute('aria-hidden', 'true')
    core.appendChild(canvas)

    const fg = () => getComputedStyle(sys).getPropertyValue('--fg').trim() || DEFAULT_FG
    const size = () => {
      const r = canvas.getBoundingClientRect()
      return { w: r.width, h: r.height, dpr: window.devicePixelRatio || 1 }
    }

    let worker: Worker | null = null
    let post: (m: SphereMessage) => void
    if (typeof canvas.transferControlToOffscreen === 'function' && typeof Worker === 'function') {
      worker = new Worker(new URL('./sphere-worker.ts', import.meta.url), { type: 'module' })
      worker.onerror = (e) => console.warn('[brand] sphere worker failed', e.message)
      const w = worker
      const offscreen = canvas.transferControlToOffscreen()
      w.postMessage({ type: 'init', canvas: offscreen, ...size(), fg: fg() } satisfies SphereMessage, [offscreen])
      post = (m) => w.postMessage(m)
    } else {
      post = sphereLoop(
        (cb) => requestAnimationFrame(cb),
        (id) => cancelAnimationFrame(id)
      )
      post({ type: 'init', canvas, ...size(), fg: fg() })
    }
    postRef.current = post
    post({ type: 'run', run: onRef.current && !reduceRef.current })

    const resize = new ResizeObserver(() => post({ type: 'size', ...size() }))
    resize.observe(canvas)
    let lastFg = fg()
    // next-themes switches the theme with a class on <html>.
    const theme = new MutationObserver(() => {
      const now = fg()
      if (now !== lastFg) post({ type: 'fg', fg: (lastFg = now) })
    })
    theme.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })

    return () => {
      postRef.current = null
      post({ type: 'run', run: false })
      resize.disconnect()
      theme.disconnect()
      worker?.terminate()
      canvas.remove()
    }
  }, [])

  return (
    <div ref={sysRef} className="orbit-sys" role="img" aria-label={label.text} lang={label.lang} data-pauses-itself="">
      <div className="plane">
        <svg className="dsvg" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          <line x1="0" y1="50" x2="100" y2="50" />
          <line x1="50" y1="0" x2="50" y2="100" />
          <circle cx="50" cy="50" r="17.4" />
        </svg>
        {ORBIT_RINGS.map(({ r }) => (
          <div key={r} className="ring" style={{ width: pct(r), height: pct(r) }} />
        ))}
        <div className="core-wrap">
          <i className="gring" />
        </div>
        <div className="core-wrap" ref={coreRef} />
        {ORBIT_RINGS.map(({ r, speed, off, partners }) => (
          <div key={r} className={speed < 0 ? 'rot ccw' : 'rot'} style={vars({ '--t': turnSeconds(speed) })}>
            {partners.map((p, j) => (
              <div key={p} className="slot" style={vars({ '--a': `${off + j * 120}deg`, '--r': r })}>
                <div className="bb">
                  <div className="node">
                    <img className="pm" src={`${PARTNER_DIR}/${p}.svg`} alt="" draggable={false} />
                  </div>
                </div>
              </div>
            ))}
          </div>
        ))}
        {ORBIT_DOTS.map(({ ring, angle, size }) => {
          const { r, speed } = ORBIT_RINGS[ring]
          return (
            <div key={ring} className={speed < 0 ? 'drot ccw' : 'drot'} style={vars({ '--t': turnSeconds(speed) })}>
              <div className="dslot" style={vars({ '--a': `${angle}deg`, '--r': r })}>
                <div className="dbb">
                  <i className="dot k" style={vars({ '--d': `${size}px` })} />
                </div>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
