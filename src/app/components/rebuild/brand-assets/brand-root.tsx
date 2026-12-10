'use client'

import { createContext, useContext, useEffect, useRef, useState, type MouseEvent, type ReactNode } from 'react'
import { copyText } from '../copy-button'
import { prefersReducedMotion } from '../visible-loop'
import { CURRENT_LINE, JUMP_OFFSET } from './brand-model'

/** A string for the browser: the words, and their language when it differs from the page's (#103). */
export type Words = { text: string; lang?: 'en' }

/** What the page says after a click: the reference script's toasts. */
export type BrandMessages = {
  copied: Words
  selectToCopy: Words
  /** With `{hex}` where the colour goes. */
  hexCopied: Words
  gradientCopied: Words
  copyFailed: Words
  svgCopied: Words
  linkCopied: Words
  shareTitle: Words
}

type Toast = (words: Words) => void

const ToastContext = createContext<Toast>(() => {})

/** Shows a message in the page's toast, for the widgets inside `BrandRoot`. */
export const useBrandToast = () => useContext(ToastContext)

/** How long the toast stays, and a swatch shows "copied" (reference). */
const TOAST_MS = 1800
const SWATCH_MS = 1400

/**
 * The Brand assets page's root, and the one place its server-rendered markup
 * becomes interactive, as the reference's script does for its shadow root:
 * - the contents list's jump links land 88px below the top and mark the
 *   section the reader is in (`aria-current`);
 * - the swatches, gradients and messaging copy buttons (`data-hex`,
 *   `data-css`, `data-copy`) copy and say so in the toast, which is a polite
 *   live region, so a screen reader hears it;
 * - Share (`data-share`) and the rail's hide and show buttons (`data-rail`).
 *
 * Clicks are handled once here rather than per button, so the page's dozens of
 * buttons stay server-rendered. Classes the reference toggles on elements that
 * never re-render (`copied` on a swatch, `aria-current` on the contents) are
 * written to the DOM directly, as it does.
 */
export function BrandRoot({
  className,
  messages,
  children,
}: {
  /** `rb-bk`, plus the DM Mono variable's class. */
  className: string
  messages: BrandMessages
  children: ReactNode
}) {
  const ref = useRef<HTMLDivElement>(null)
  const [message, setMessage] = useState<Words | null>(null)
  const [shown, setShown] = useState(false)
  const [railOff, setRailOff] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)

  const toast: Toast = (words) => {
    setMessage(words)
    setShown(true)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setShown(false), TOAST_MS)
  }

  useEffect(() => () => clearTimeout(timer.current), [])

  useEffect(() => {
    const root = ref.current
    if (!root) return
    const links = [...root.querySelectorAll<HTMLAnchorElement>('#toc a[href^="#"]')]
    const sections = links.map((a) => document.getElementById(a.hash.slice(1)))
    let frame = 0
    const spy = () => {
      frame = 0
      let current = -1
      sections.forEach((s, i) => {
        if (s && s.getBoundingClientRect().top < CURRENT_LINE) current = i
      })
      links.forEach((a, i) => {
        if (i === current) a.setAttribute('aria-current', 'true')
        else a.removeAttribute('aria-current')
      })
    }
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(spy)
    }
    spy()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      window.removeEventListener('scroll', onScroll)
      cancelAnimationFrame(frame)
    }
  }, [])

  // The hidden rail is see-through and unclickable; `inert` takes it out of the
  // tab order too, and focus moves to whichever button now holds the rail.
  useEffect(() => {
    const root = ref.current
    if (!root) return
    const side = root.querySelector('.side')
    side?.toggleAttribute('inert', railOff)
  }, [railOff])

  const setRail = (off: boolean) => {
    setRailOff(off)
    const root = ref.current
    // After the class lands, so the button being focused is displayed.
    requestAnimationFrame(() =>
      root?.querySelector<HTMLElement>(off ? '[data-rail="show"]' : '[data-rail="hide"]')?.focus()
    )
  }

  const jump = (a: HTMLAnchorElement) => {
    const id = a.hash.slice(1)
    const target = id ? document.getElementById(id) : null
    if (!target) return false
    window.scrollTo({
      top: target.getBoundingClientRect().top + window.scrollY - JUMP_OFFSET,
      behavior: prefersReducedMotion() ? 'auto' : 'smooth',
    })
    history.replaceState(history.state, '', `#${id}`)
    // Where the next Tab starts, as following the link natively would.
    if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1')
    target.focus({ preventScroll: true })
    return true
  }

  const share = async () => {
    const url = location.href.split('#')[0]
    if (navigator.share) {
      try {
        await navigator.share({ title: messages.shareTitle.text, url })
      } catch (error) {
        // Dismissing the sheet rejects too; the reference treats every rejection as done.
        if (!(error instanceof DOMException && error.name === 'AbortError')) console.warn('[brand] share failed', error)
      }
      return
    }
    if (await copyText(url)) toast(messages.linkCopied)
    else toast({ text: url })
  }

  const onClick = (e: MouseEvent<HTMLDivElement>) => {
    const el = (e.target as Element).closest<HTMLElement>(
      'a[href^="#"], [data-hex], [data-css], [data-copy], [data-share], [data-rail]'
    )
    if (!el || !e.currentTarget.contains(el)) return
    if (el instanceof HTMLAnchorElement) {
      if (jump(el)) e.preventDefault()
      return
    }
    const { hex, css, copy, rail } = el.dataset
    if (hex) {
      void copyText(hex).then((ok) => {
        if (!ok) return toast(messages.copyFailed)
        el.classList.add('copied')
        setTimeout(() => el.classList.remove('copied'), SWATCH_MS)
        toast({ ...messages.hexCopied, text: messages.hexCopied.text.replace('{hex}', hex) })
      })
    } else if (css) {
      void copyText(`${css};`).then((ok) => toast(ok ? messages.gradientCopied : messages.copyFailed))
    } else if (copy) {
      void copyText(copy).then((ok) => toast(ok ? messages.copied : messages.selectToCopy))
    } else if ('share' in el.dataset) {
      void share()
    } else if (rail) {
      setRail(rail === 'hide')
    }
  }

  return (
    <ToastContext value={toast}>
      {/* Clicks only: every target is a native button or link, with its own keyboard handling. */}
      <div ref={ref} className={railOff ? `${className} railoff-on` : className} onClick={onClick}>
        {children}
        {/* The words stay while it fades out, as the reference's do. */}
        <div className={shown ? 'toast on' : 'toast'} role="status" aria-live="polite" lang={message?.lang}>
          {message?.text}
        </div>
      </div>
    </ToastContext>
  )
}
