'use client'

import { useEffect, useRef, useState, useSyncExternalStore, type KeyboardEvent, type RefObject } from 'react'

/** Below this width a step jump scrolls the visual into view and the step bar floats. */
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
export function useHydrated() {
  return useSyncExternalStore(
    noSubscription,
    () => true,
    () => false
  )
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

/**
 * A list of steps that follows the scroll (reference `r16a.js` `addWalk`):
 * the current step is the one the reader has scrolled to; clicking a step,
 * Enter or Space on it, or the Previous / Next bar jumps to it and holds it
 * until the reader scrolls on. A list too wide for the screen scrolls
 * sideways to the current step until the reader touches it.
 *
 * `k` is -1 until the first walk runs (the server render). `visual`, when
 * given, is what a jump on a narrow screen scrolls to; otherwise the step.
 */
export function useStepWalk<L extends HTMLElement>(
  list: RefObject<L | null>,
  count: number,
  visual?: RefObject<HTMLElement | null>
) {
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
    const box = list.current
    if (!box) return
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const items = () => Array.from(box.children) as HTMLElement[]
    let raf = 0
    const walk = () => {
      raf = 0
      // A jump's smooth scroll passes the other steps on the way; they must not take over.
      if (jumping.current) return
      if (pin.current !== null) {
        if (Math.abs(window.scrollY - pin.current) < window.innerHeight * 0.35) return
        pin.current = null
      }
      const els = items()
      const index = walkIndex(
        els.map((el) => el.getBoundingClientRect().top),
        box.getBoundingClientRect(),
        window.innerHeight
      )
      if (index === current.current) return
      current.current = index
      setK(index)
      if (!touched.current && box.scrollWidth - box.clientWidth > 4) {
        const first = box.firstElementChild as HTMLElement
        box.scrollTo({ left: els[index].offsetLeft - first.offsetLeft, behavior: reduce ? 'auto' : 'smooth' })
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
    box.addEventListener('pointerdown', onPointer, { passive: true })

    // The step bar floats at the foot of the screen while the section fills its middle.
    const zone = box.closest('section') ?? box.parentElement ?? box
    const io = new IntersectionObserver(
      (entries) => setFloat(entries[entries.length - 1].isIntersecting && window.innerWidth < NARROW_BELOW),
      { rootMargin: '-35% 0px -35% 0px' }
    )
    io.observe(zone)
    return () => {
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
      box.removeEventListener('pointerdown', onPointer)
      cancelAnimationFrame(raf)
      io.disconnect()
      jumping.current?.()
    }
  }, [list])

  const go = (target: number) => {
    const index = Math.max(0, Math.min(count - 1, target))
    current.current = index
    setK(index)
    if (window.innerWidth < NARROW_BELOW) {
      const el = visual?.current ?? (list.current?.children[index] as HTMLElement | undefined)
      if (!el) return
      const y = Math.max(0, el.getBoundingClientRect().top + window.scrollY - HEADER)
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

  const onKey = (e: KeyboardEvent<HTMLElement>, i: number) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      go(i)
    }
  }

  /** The props that make step `i` a control, once the script runs. */
  const stepProps = (i: number) =>
    live
      ? {
          role: 'button' as const,
          tabIndex: 0,
          // Which step the picture shows, for a reader who cannot see the highlight.
          'aria-current': i === k ? ('step' as const) : undefined,
          onClick: () => go(i),
          onKeyDown: (e: KeyboardEvent<HTMLElement>) => onKey(e, i),
        }
      : {}

  return { k, live, float, go, stepProps }
}
