'use client'

import { useEffect, useRef, useState, useSyncExternalStore, type KeyboardEvent, type ReactNode } from 'react'
import type { StringProps } from '../string-props'

/** Below this width a step jump scrolls the signed order into view and the step bar floats. */
const NARROW_BELOW = 760
/** The site header's height, kept clear when a step jump scrolls. */
const HEADER = 76
/** A jump's scroll counts as finished once no scroll event has come for this long. */
const SETTLE_MS = 150

const noSubscription = () => () => {}

/**
 * False in the server render and during hydration, true after: the steps
 * become controls only once the script that drives them is running, as in the
 * reference (whose markup has plain steps until `r16a.js` upgrades them).
 */
function useHydrated() {
  return useSyncExternalStore(
    noSubscription,
    () => true,
    () => false
  )
}

export interface SignStep {
  kicker: StringProps
  title: StringProps
  body: StringProps
}

/**
 * Which step the reader has scrolled to (reference `r16a.js` `walkIndex`).
 * When the steps are stacked and the list is tall, the last step whose top has
 * passed the middle of the screen; otherwise the list's progress through the
 * middle 70% of the screen, split evenly between the steps.
 */
export function walkIndex(tops: readonly number[], box: { top: number; height: number }, viewport: number): number {
  const n = tops.length
  const stacked = tops[n - 1] - tops[0] > 24
  if (stacked && box.height > viewport * 0.6) {
    let k = 0
    tops.forEach((top, i) => {
      if (top < viewport * 0.5) k = i
    })
    return k
  }
  const p = (viewport * 0.85 - box.top) / (viewport * 0.7)
  return Math.max(0, Math.min(n - 1, Math.floor(p * n)))
}

/** The signed-order window's classes at step `k` (-1: before the script, the finished state). */
export function signWindowClass(k: number): string {
  return ['rvb-signwin', k >= 0 && 'play', (k < 0 || k >= 1) && 's2', (k < 0 || k >= 2) && 's3']
    .filter(Boolean)
    .join(' ')
}

/**
 * "How signing works": three steps beside the signed order they build up
 * (reference `r16a.js`, which takes over the `[data-rvb-sign]` window on this
 * page). The step follows the scroll position; clicking a step, Enter or Space
 * on it, or the Previous / Next bar under the list jumps to it and holds it
 * until the reader scrolls on. The window shows the order, then the execution
 * line, then the contract's check, as the step advances.
 *
 * Rendered finished (all three stages shown) by the server, as the reference
 * markup is; the steps become controls and the bar appears once this runs.
 */
export function SignWalk({
  steps,
  windowLabel,
  windowLang,
  prev,
  next,
  children,
}: {
  steps: readonly SignStep[]
  /** The window's accessible name: it is a picture (`role="img"`) of the order. */
  windowLabel: string
  windowLang?: 'en'
  prev: { text: string; lang?: 'en' }
  next: { text: string; lang?: 'en' }
  /** The window's contents. */
  children: ReactNode
}) {
  const listRef = useRef<HTMLOListElement>(null)
  const windowRef = useRef<HTMLDivElement>(null)
  const [k, setK] = useState(-1)
  const live = useHydrated()
  const [float, setFloat] = useState(false)
  /** Set by a jump: the scroll position it left, which holds the step until the reader moves on. */
  const pin = useRef<number | null>(null)
  const touched = useRef(false)
  const current = useRef(-1)
  /** While a jump's own scroll is under way: ends it early (and is null otherwise). */
  const jumping = useRef<(() => void) | null>(null)

  useEffect(() => {
    const list = listRef.current
    if (!list) return
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const items = () => Array.from(list.children) as HTMLElement[]
    let raf = 0
    const walk = () => {
      raf = 0
      // A jump's smooth scroll passes the other steps on the way; they must not take over.
      if (jumping.current) return
      if (pin.current !== null) {
        if (Math.abs(window.scrollY - pin.current) < window.innerHeight * 0.35) return
        pin.current = null
      }
      const lis = items()
      const r = list.getBoundingClientRect()
      const index = walkIndex(
        lis.map((li) => li.getBoundingClientRect().top),
        r,
        window.innerHeight
      )
      if (index === current.current) return
      current.current = index
      setK(index)
      if (!touched.current && list.scrollWidth - list.clientWidth > 4) {
        const first = list.firstElementChild as HTMLElement
        list.scrollTo({ left: lis[index].offsetLeft - first.offsetLeft, behavior: reduce ? 'auto' : 'smooth' })
      }
    }
    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(walk)
    }
    const onPointer = () => {
      touched.current = true
    }
    walk()
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule)
    list.addEventListener('pointerdown', onPointer, { passive: true })

    // The step bar floats at the foot of the screen while the section fills its middle.
    const zone = list.closest('section') ?? list.parentElement ?? list
    const io = new IntersectionObserver(
      (entries) => setFloat(entries[entries.length - 1].isIntersecting && window.innerWidth < NARROW_BELOW),
      { rootMargin: '-35% 0px -35% 0px' }
    )
    io.observe(zone)
    return () => {
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
      list.removeEventListener('pointerdown', onPointer)
      cancelAnimationFrame(raf)
      io.disconnect()
      jumping.current?.()
    }
  }, [])

  const go = (target: number) => {
    const index = Math.max(0, Math.min(steps.length - 1, target))
    current.current = index
    setK(index)
    if (window.innerWidth < NARROW_BELOW) {
      const visual = windowRef.current ?? (listRef.current?.children[index] as HTMLElement | undefined)
      if (!visual) return
      const y = Math.max(0, visual.getBoundingClientRect().top + window.scrollY - HEADER)
      const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      // Unlike the reference, hold the step through the scroll and pin it where the scroll
      // ends: pinning the destination up front let the first frames of a long smooth scroll
      // (more than 35% of the screen away) clear the pin and walk to another step.
      jumping.current?.()
      let timer = setTimeout(() => finish(), SETTLE_MS)
      const onScroll = () => {
        clearTimeout(timer)
        timer = setTimeout(() => finish(), SETTLE_MS)
      }
      const finish = () => {
        clearTimeout(timer)
        window.removeEventListener('scroll', onScroll)
        jumping.current = null
        pin.current = window.scrollY
      }
      jumping.current = finish
      window.addEventListener('scroll', onScroll, { passive: true })
      window.scrollTo({ top: y, behavior: reduce ? 'auto' : 'smooth' })
    } else {
      pin.current = window.scrollY
    }
  }
  const onKey = (e: KeyboardEvent<HTMLLIElement>, i: number) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      go(i)
    }
  }

  // Before the script runs, the first step is lit and every stage is shown (the reference markup).
  const on = k < 0 ? 0 : k
  const at = Math.max(0, k)
  return (
    <div className="rvb-sign">
      <div className="r23-col">
        <ol ref={listRef} className={live ? 'rvb-steps r16-steps-on' : 'rvb-steps'} id="rvbSteps">
          {steps.map((s, i) => (
            <li
              key={i}
              data-n={i + 1}
              className={[i === on && 'on', live && 'r23-step'].filter(Boolean).join(' ') || undefined}
              role={live ? 'button' : undefined}
              tabIndex={live ? 0 : undefined}
              onClick={live ? () => go(i) : undefined}
              onKeyDown={live ? (e) => onKey(e, i) : undefined}
            >
              <span className="k" {...s.kicker} />
              <h4 {...s.title} />
              <p {...s.body} />
            </li>
          ))}
        </ol>
        {live ? (
          <div className={float ? 'r23-stepnav r23-float' : 'r23-stepnav'}>
            <button
              type="button"
              className="r23-prev"
              aria-label={prev.text}
              lang={prev.lang}
              disabled={at <= 0}
              onClick={() => go(at - 1)}
            >
              &larr;
            </button>
            <span className="r23-at">
              {at + 1} / {steps.length}
            </span>
            <button
              type="button"
              className="r23-next"
              lang={next.lang}
              disabled={at >= steps.length - 1}
              onClick={() => go(at + 1)}
            >
              {next.text} &rarr;
            </button>
          </div>
        ) : null}
      </div>
      <div
        ref={windowRef}
        className={signWindowClass(k)}
        role="img"
        aria-label={windowLabel}
        lang={windowLang}
        data-r16-sign="#rvbSteps"
      >
        {children}
      </div>
    </div>
  )
}
