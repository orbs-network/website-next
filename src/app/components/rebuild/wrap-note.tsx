'use client'

import { useEffect, useRef, useState, type ReactNode } from 'react'

/**
 * A hero's `.sub-note` that knows when it has wrapped (reference `r16b.js`
 * `checkNotes`): once its visible parts no longer share a line it takes
 * `r16b-wrapped`, and the page's CSS hides the `/` separator between them and
 * stacks the parts. Children with `aria-hidden="true"` (the separator) are not
 * counted.
 */
export function WrapNote({ className, lang, children }: { className: string; lang?: 'en'; children: ReactNode }) {
  const ref = useRef<HTMLParagraphElement>(null)
  const [wrapped, setWrapped] = useState(false)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    let live = true
    const check = () => {
      if (!live) return
      const kids = Array.from(el.children).filter((c) => c.getAttribute('aria-hidden') !== 'true')
      if (kids.length < 2) return setWrapped(false)
      // Measure unwrapped: the wrapped layout stacks the parts, which would always read as wrapped.
      el.classList.remove('r16b-wrapped')
      const top = kids[0].getBoundingClientRect().top
      const next = kids.some((k) => Math.abs(k.getBoundingClientRect().top - top) > 4)
      el.classList.toggle('r16b-wrapped', next)
      setWrapped(next)
    }
    check()
    const ro = new ResizeObserver(check)
    ro.observe(el.parentElement ?? el)
    void document.fonts?.ready.then(check)
    return () => {
      live = false
      ro.disconnect()
    }
  }, [])

  return (
    <p ref={ref} className={wrapped ? `${className} r16b-wrapped` : className} lang={lang}>
      {children}
    </p>
  )
}
