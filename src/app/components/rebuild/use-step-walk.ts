'use client'

import { useEffect, useRef, useState, useSyncExternalStore, type KeyboardEvent, type RefObject } from 'react'

/** Below this width a step jump scrolls the visual into view and the step bar floats. */
const NARROW_BELOW = 760
/** The site header's height, kept clear when a step jump scrolls. */
const HEADER = 76
/** A jump's scroll counts as finished once no scroll event has come for this long. */
const SETTLE_MS = 150
/** How far the floating step bar sits above the foot of the screen (its CSS `bottom`). */
export const FLOAT_INSET = 16

/**
 * Whether the step bar floats at the foot of a `width` x `viewport` screen
 * while its section spans `zone` and its place in the page (`slot`, which
 * keeps its height while the bar floats) is where `slot` says. Only on a
 * narrow screen, once the section's top has passed 65% of the screen, and:
 *
 * - not while its place is on screen: there it sits in place;
 * - only while the section still runs under the whole bar. Past that the bar
 *   would sit over whatever follows the section (the Agentic page's "Chain
 *   details in the docs" link), so it docks.
 */
export function floatsAt(
  zone: { top: number; bottom: number },
  slot: { top: number; bottom: number } | null,
  viewport: number,
  width: number
): boolean {
  if (width >= NARROW_BELOW || zone.top >= viewport * 0.65 || zone.bottom <= viewport - FLOAT_INSET) return false
  return !slot || slot.top < HEADER || slot.bottom > viewport
}

/**
 * Where a step jump on a narrow screen scrolls to (page coordinates): the
 * picture's top just under the header. With `barBottom` (a step bar that does
 * not float, below the picture), far enough that the bar's foot clears the
 * screen's foot by `FLOAT_INSET` too, when the two do not fit together.
 */
export function jumpTarget(visualTop: number, barBottom: number | null, viewport: number): number {
  const underHeader = visualTop - HEADER
  const barShown = barBottom === null ? -Infinity : barBottom + FLOAT_INSET - viewport
  return Math.max(0, underHeader, barShown)
}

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
 * `slot` goes on the wrapper round the step bar, which keeps the bar's height
 * while it floats (see `floatsAt`).
 *
 * `narrowFollowsScroll: false` stops the scroll driving the walk on a narrow
 * screen: there it starts at the first step and moves only when the reader
 * picks a step or uses the bar. For a picture that sits below its steps, which
 * the scroll would otherwise walk to the last step before it is on screen.
 *
 * `floats: false` keeps the step bar in its place on a narrow screen, for a
 * walk whose section has text all the way down, which a floating bar would
 * cover (dSPOT's signing, design QA 16 Dec). A jump there scrolls so the bar
 * stays on screen with the picture: the picture's top under the header if
 * both fit, else as much of the picture as fits above the bar.
 */
export function useStepWalk<L extends HTMLElement>(
  list: RefObject<L | null>,
  count: number,
  visual?: RefObject<HTMLElement | null>,
  { narrowFollowsScroll = true, floats = true }: { narrowFollowsScroll?: boolean; floats?: boolean } = {}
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
  /** The step bar's place in the page: the caller's wrapper round `StepNav`. */
  const slot = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const box = list.current
    if (!box) return
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const items = () => Array.from(box.children) as HTMLElement[]
    let raf = 0
    // The step bar floats at the foot of the screen while the section fills it.
    const zone = box.closest('section') ?? box.parentElement ?? box
    const walk = () => {
      raf = 0
      if (floats) {
        const place = slot.current?.getBoundingClientRect() ?? null
        setFloat(floatsAt(zone.getBoundingClientRect(), place, window.innerHeight, window.innerWidth))
      }
      // A jump's smooth scroll passes the other steps on the way; they must not take over.
      if (jumping.current) return
      if (!narrowFollowsScroll && window.innerWidth < NARROW_BELOW) {
        // Only the reader moves the walk here: it starts at the first step.
        if (current.current < 0) {
          current.current = 0
          setK(0)
        }
        return
      }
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
    return () => {
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
      box.removeEventListener('pointerdown', onPointer)
      cancelAnimationFrame(raf)
      jumping.current?.()
    }
  }, [list, narrowFollowsScroll, floats])

  const go = (target: number) => {
    const index = Math.max(0, Math.min(count - 1, target))
    current.current = index
    setK(index)
    if (window.innerWidth < NARROW_BELOW) {
      const el = visual?.current ?? (list.current?.children[index] as HTMLElement | undefined)
      if (!el) return
      // A bar that stays in place must stay on screen: it is what the reader taps next.
      const bar = floats ? null : slot.current?.getBoundingClientRect()
      const y = jumpTarget(
        el.getBoundingClientRect().top + window.scrollY,
        bar ? bar.bottom + window.scrollY : null,
        window.innerHeight
      )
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

  return { k, live, float, go, stepProps, slot }
}
