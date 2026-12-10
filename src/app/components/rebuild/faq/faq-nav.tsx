'use client'

import { useEffect, useRef, type ReactNode } from 'react'
import { currentSection } from './faq-model'

/**
 * The section nav beside the questions, marking the section the reader is in
 * with `aria-current`, as the reference's `site.js` does for `.ip-faq-nav`:
 * the last section whose top has passed 200px, updated on scroll and on a
 * click. Below 900px the nav is a row of pills and the current one is filled.
 *
 * The links are server-rendered with the first section current (the
 * reference's state once its script has run), so nothing moves on hydration.
 * The attribute is set on the DOM directly rather than through state: a scroll
 * handler that re-rendered would cost a React pass per frame for one
 * attribute. Reads are batched into one animation frame per scroll burst.
 */
export function FaqNav({ label, lang, children }: { label: string; lang?: string; children: ReactNode }) {
  const ref = useRef<HTMLElement>(null)

  useEffect(() => {
    const nav = ref.current
    if (!nav) return
    const links = [...nav.querySelectorAll<HTMLAnchorElement>('a[href^="#"]')]
    if (!links.length) return
    const idOf = (a: HTMLAnchorElement) => a.getAttribute('href')!.slice(1)
    const set = (id: string) => {
      for (const a of links) a.setAttribute('aria-current', idOf(a) === id ? 'true' : 'false')
    }

    let frame = 0
    const update = () => {
      frame = 0
      const sections = links.flatMap((a) => {
        const el = document.getElementById(idOf(a))
        return el ? [{ id: el.id, top: el.getBoundingClientRect().top }] : []
      })
      if (sections.length) set(currentSection(sections))
    }
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update)
    }
    const onClick = (e: MouseEvent) => {
      const a = (e.target as Element).closest('a')
      if (a && links.includes(a as HTMLAnchorElement)) set(idOf(a as HTMLAnchorElement))
    }

    update()
    window.addEventListener('scroll', onScroll, { passive: true })
    nav.addEventListener('click', onClick)
    return () => {
      window.removeEventListener('scroll', onScroll)
      nav.removeEventListener('click', onClick)
      cancelAnimationFrame(frame)
    }
  }, [])

  return (
    <nav ref={ref} className="ip-faq-nav" aria-label={label} lang={lang}>
      {children}
    </nav>
  )
}
