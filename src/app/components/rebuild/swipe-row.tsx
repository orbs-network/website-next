'use client'

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'

/**
 * Which of the reference's two swipe cues a row takes.
 * - `r16` (`r16a.js`): the cue under card rows on most pages.
 * - `r16b` (`r16b.js`): the dSPOT-family cue under card rows.
 * - `r16b-table`: the same for a comparison table: the row is wrapped in
 *   `.r16b-sx` (which fades the cut-off edge while more is to the right), the
 *   cue reads "Swipe to compare" and has no "2 / 4" count.
 */
export type SwipeKind = 'r16' | 'r16b' | 'r16b-table'

interface SwipeState {
  on: boolean
  /** Scrolled away from the start (the arrow stops nudging). */
  moved: boolean
  /** More to the right (`r16b-more`). */
  more: boolean
  width: number
  shift: number
  index: number
  count: number
}

const OFF: SwipeState = { on: false, moved: false, more: false, width: 0, shift: 0, index: 0, count: 0 }

/**
 * A row of cards (or a wide table) that becomes a horizontal swipe strip on
 * narrow screens (the page's CSS), with the reference's cue under it: "Swipe →",
 * a progress bar and "2 / 4". The cue shows only while the row actually
 * overflows, so on wide screens it is absent.
 *
 * The cue is decoration (`aria-hidden`): the cards are all in the reading
 * order whatever the scroll position.
 */
export function SwipeRow({
  className,
  style,
  swipeLabel,
  swipeLang,
  kind = 'r16',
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
  const r16b = kind !== 'r16'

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
      const cs = getComputedStyle(el)
      // r16a measures from the scroll padding, r16b from the padding.
      const left = el.getBoundingClientRect().left + (parseFloat(r16b ? cs.paddingLeft : cs.scrollPaddingLeft) || 0)
      let index = 0
      let best = Infinity
      kids.forEach((kid, i) => {
        const dx = Math.abs(kid.getBoundingClientRect().left - left)
        if (dx < best) {
          best = dx
          index = i
        }
      })
      if (r16b ? el.scrollLeft >= max - 4 : p > 0.98) index = kids.length - 1
      const scrolled = el.scrollLeft > 8
      setState((s) => ({
        on,
        // r16a keeps the arrow still once the reader has swiped; r16b follows the position.
        moved: r16b ? scrolled : s.moved || scrolled,
        more: el.scrollLeft < max - 4,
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
  }, [r16b])

  const table = kind === 'r16b-table'
  const cueClass = [r16b ? 'r16b-cue' : 'r16-swipe-cue', table && 'is-table', state.on && 'on', state.moved && 'moved']
    .filter(Boolean)
    .join(' ')
  const row = (
    <div ref={ref} className={className} style={style}>
      {children}
    </div>
  )
  return (
    <>
      {table ? <div className={state.on && state.more ? 'r16b-sx r16b-more' : 'r16b-sx'}>{row}</div> : row}
      <div className={cueClass} aria-hidden="true">
        <span className="t" lang={swipeLang}>
          {swipeLabel} <b>&rarr;</b>
        </span>
        <span className="bar">
          <i style={{ width: `${state.width}%`, transform: `translateX(${state.shift}%)` }} />
        </span>
        {table ? null : <span className="n">{state.on ? `${state.index + 1} / ${state.count}` : ''}</span>}
      </div>
    </>
  )
}
