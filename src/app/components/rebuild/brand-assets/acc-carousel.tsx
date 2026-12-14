'use client'

import { useEffect, useRef, type ReactNode } from 'react'
import { NextArrow } from './brand-icons'
import type { Words } from './brand-root'

/** A mouse that moves further than this between press and release was dragging, not clicking (reference). */
const DRAG_PX = 3

/**
 * The primary and secondary colour groups. On a narrow screen they are a
 * sideways scroller (brand-assets.css), with a control beside the first heading,
 * labelled with the second heading's own words, that scrolls on to the
 * secondary colours and fades once it has (after the reference
 * script, `.accw`). A mouse can drag it too; a drag does not copy the swatch
 * it started on. Touch scrolls natively.
 */
export function AccCarousel({ label, children }: { label: Words; children: ReactNode }) {
  const accRef = useRef<HTMLDivElement>(null)
  const nextRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    const acc = accRef.current
    const next = nextRef.current
    const wrap = acc?.parentElement
    if (!acc || !next || !wrap) return

    let frame = 0
    const update = () => {
      frame = 0
      const heading = acc.querySelector('.sub-h')
      if (heading) {
        const h = heading.getBoundingClientRect()
        const w = wrap.getBoundingClientRect()
        if (h.height) next.style.top = `${Math.round(h.top - w.top + (h.height - next.offsetHeight) / 2)}px`
      }
      const end = acc.scrollLeft > acc.clientWidth * 0.25 || acc.scrollWidth <= acc.clientWidth + 4
      next.classList.toggle('end', end)
      // Faded out, it is out of the tab order too; a reader who pressed it
      // lands on the colours it scrolled to rather than on nothing.
      if (end && document.activeElement === next)
        acc.querySelector<HTMLElement>(':scope > :nth-child(2) button')?.focus({ preventScroll: true })
      next.inert = end
    }
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update)
    }
    const resize = new ResizeObserver(schedule)
    resize.observe(acc)
    acc.addEventListener('scroll', schedule, { passive: true })

    let down = false
    let moved = false
    let startX = 0
    let startLeft = 0
    const onDown = (e: PointerEvent) => {
      if (e.pointerType === 'touch' || e.button !== 0) return
      down = true
      moved = false
      startX = e.clientX
      startLeft = acc.scrollLeft
      acc.classList.add('drag')
    }
    const onMove = (e: PointerEvent) => {
      if (!down) return
      const dx = e.clientX - startX
      if (Math.abs(dx) > DRAG_PX) moved = true
      acc.scrollLeft = startLeft - dx
    }
    const onUp = () => {
      if (!down) return
      down = false
      acc.classList.remove('drag')
    }
    const onClickCapture = (e: MouseEvent) => {
      if (!moved) return
      e.stopPropagation()
      e.preventDefault()
      moved = false
    }
    acc.addEventListener('pointerdown', onDown)
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
    window.addEventListener('pointercancel', onUp)
    acc.addEventListener('click', onClickCapture, true)

    update()
    return () => {
      cancelAnimationFrame(frame)
      resize.disconnect()
      acc.removeEventListener('scroll', schedule)
      acc.removeEventListener('pointerdown', onDown)
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
      window.removeEventListener('pointercancel', onUp)
      acc.removeEventListener('click', onClickCapture, true)
    }
  }, [])

  const scrollOn = () => {
    const acc = accRef.current
    if (acc) acc.scrollTo({ left: acc.clientWidth * 0.9, behavior: 'smooth' })
  }

  return (
    <div className="accw">
      <div className="acc" ref={accRef}>
        {children}
      </div>
      <button ref={nextRef} type="button" className="acc-next" lang={label.lang} onClick={scrollOn}>
        {label.text}
        <NextArrow />
      </button>
    </div>
  )
}
