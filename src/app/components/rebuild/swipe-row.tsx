'use client'

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'

/**
 * A row of cards that becomes a horizontal swipe strip on narrow screens
 * (the page's CSS, at 37.5em), with the reference's cue under it: "Swipe →", a
 * progress bar and "2 / 4" (reference `r16a.js`). The cue shows only while the
 * row actually overflows, so on wide screens it is absent.
 *
 * The cue is decoration (`aria-hidden`): the cards are all in the reading
 * order whatever the scroll position.
 */
export function SwipeRow({
  className,
  style,
  swipeLabel,
  swipeLang,
  children,
}: {
  className: string
  /** The row's inline style, kept as the reference wrote it (CSS may match on it). */
  style?: CSSProperties
  swipeLabel: string
  swipeLang?: 'en'
  children: ReactNode
}) {
  const ref = useRef<HTMLDivElement>(null)
  const [state, setState] = useState<{ on: boolean; width: number; shift: number; index: number; count: number }>({
    on: false,
    width: 0,
    shift: 0,
    index: 0,
    count: 0,
  })
  const [moved, setMoved] = useState(false)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const measure = () => {
      const max = el.scrollWidth - el.clientWidth
      const on = el.clientWidth > 0 && max > 4
      if (!on) return setState((s) => (s.on ? { ...s, on: false } : s))
      const vis = el.clientWidth / el.scrollWidth
      const p = Math.min(1, Math.max(0, el.scrollLeft / max))
      const kids = Array.from(el.children)
      const left = el.getBoundingClientRect().left + (parseFloat(getComputedStyle(el).scrollPaddingLeft) || 0)
      let index = 0
      let best = Infinity
      kids.forEach((kid, i) => {
        const dx = Math.abs(kid.getBoundingClientRect().left - left)
        if (dx < best) {
          best = dx
          index = i
        }
      })
      if (p > 0.98) index = kids.length - 1
      setState({ on, width: vis * 100, shift: p * (1 / vis - 1) * 100, index, count: kids.length })
    }
    const onScroll = () => {
      if (el.scrollLeft > 8) setMoved(true)
      measure()
    }
    measure()
    el.addEventListener('scroll', onScroll, { passive: true })
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => {
      el.removeEventListener('scroll', onScroll)
      ro.disconnect()
    }
  }, [])

  const cueClass = ['r16-swipe-cue', state.on && 'on', moved && 'moved'].filter(Boolean).join(' ')
  return (
    <>
      <div ref={ref} className={className} style={style}>
        {children}
      </div>
      <div className={cueClass} aria-hidden="true">
        <span className="t" lang={swipeLang}>
          {swipeLabel} <b>&rarr;</b>
        </span>
        <span className="bar">
          <i style={{ width: `${state.width}%`, transform: `translateX(${state.shift}%)` }} />
        </span>
        <span className="n">{state.on ? `${state.index + 1} / ${state.count}` : ''}</span>
      </div>
    </>
  )
}
