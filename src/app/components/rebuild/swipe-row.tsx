'use client'

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import './carousel.css'

/**
 * What the row holds.
 * - `cards`: a row of cards, a swipe strip at 600px and below (`.rb-carousel-row`).
 * - `table`: a wide table, which scrolls whenever it does not fit. Its cut-off
 *   edge fades while there is more to the right, and the cue has no "2 / 4".
 */
export type SwipeKind = 'cards' | 'table'

interface SwipeState {
  on: boolean
  /** Swiped at least once (the arrow stops nudging). */
  moved: boolean
  /** More to the right (the table's fade). */
  more: boolean
  /** Nothing inside takes focus, so the row itself must, for the keyboard. */
  focusable: boolean
  width: number
  shift: number
  index: number
  count: number
}

const OFF: SwipeState = {
  on: false,
  moved: false,
  more: false,
  focusable: false,
  width: 0,
  shift: 0,
  index: 0,
  count: 0,
}
const FOCUSABLE = 'a[href], button, input, select, textarea, summary, [tabindex]:not([tabindex="-1"])'

/**
 * A row of cards (or a wide table) that scrolls sideways on narrow screens,
 * with the cue under it: "Swipe →", a progress bar and "2 / 4". The cue shows
 * only while the row actually overflows, so on wide screens it is absent.
 *
 * Every carousel on the rebuilt pages is one of these, styled once in
 * `carousel.css` (class names there). A page passes its own grid class and
 * needs no carousel CSS of its own.
 *
 * The arrow is a span, not the reference's `<b>`: pages recolour every `b` in
 * some bands, which turned one cue's arrow black.
 *
 * The native scrollbar is hidden; the cue stands in for it. The cue is
 * decoration (`aria-hidden`): the cards are all in the reading order whatever
 * the scroll position. A row with nothing focusable inside joins the Tab order
 * while it overflows, so a keyboard can still scroll it.
 */
export function SwipeRow({
  className,
  style,
  swipeLabel,
  swipeLang,
  kind = 'cards',
  children,
}: {
  className: string
  /** The row's inline style, kept as the reference wrote it (CSS may match on it). */
  style?: CSSProperties
  swipeLabel: string
  swipeLang?: 'en'
  kind?: SwipeKind
  children: ReactNode
}) {
  const ref = useRef<HTMLDivElement>(null)
  const [state, setState] = useState<SwipeState>(OFF)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const measure = () => {
      const max = el.scrollWidth - el.clientWidth
      const on = el.clientWidth > 0 && max > 4
      if (!on) return setState((s) => (s.on || s.more ? { ...s, on: false, more: false } : s))
      const vis = el.clientWidth / el.scrollWidth
      const p = Math.min(1, Math.max(0, el.scrollLeft / max))
      const kids = Array.from(el.children)
      // The card nearest the row's start (its padding: the strip's gutter) is the current one.
      const left = el.getBoundingClientRect().left + (parseFloat(getComputedStyle(el).paddingLeft) || 0)
      let index = 0
      let best = Infinity
      kids.forEach((kid, i) => {
        const dx = Math.abs(kid.getBoundingClientRect().left - left)
        if (dx < best) {
          best = dx
          index = i
        }
      })
      // The last card cannot reach the start; at the end of the row it is the current one.
      if (el.scrollLeft >= max - 4) index = kids.length - 1
      setState((s) => ({
        on,
        moved: s.moved || el.scrollLeft > 8,
        more: el.scrollLeft < max - 4,
        focusable: !el.querySelector(FOCUSABLE),
        width: vis * 100,
        shift: p * (1 / vis - 1) * 100,
        index,
        count: kids.length,
      }))
    }
    measure()
    el.addEventListener('scroll', measure, { passive: true })
    // Also catches a table inside a closed <details> being opened (its width goes from 0).
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => {
      el.removeEventListener('scroll', measure)
      ro.disconnect()
    }
  }, [])

  const table = kind === 'table'
  const cueClass = ['rb-swipe-cue', table && 'is-table', state.on && 'on', state.moved && 'moved']
    .filter(Boolean)
    .join(' ')
  const row = (
    <div
      ref={ref}
      className={`${className} rb-carousel${table ? '' : ' rb-carousel-row'}`}
      style={style}
      tabIndex={state.on && state.focusable ? 0 : undefined}
    >
      {children}
    </div>
  )
  return (
    <>
      {table ? <div className={state.on && state.more ? 'rb-carousel-fade more' : 'rb-carousel-fade'}>{row}</div> : row}
      <div className={cueClass} aria-hidden="true">
        <span className="t" lang={swipeLang}>
          {swipeLabel} <span className="arrow">&rarr;</span>
        </span>
        <span className="bar">
          <i style={{ width: `${state.width}%`, transform: `translateX(${state.shift}%)` }} />
        </span>
        {table ? null : <span className="n">{state.on ? `${state.index + 1} / ${state.count}` : ''}</span>}
      </div>
    </>
  )
}
