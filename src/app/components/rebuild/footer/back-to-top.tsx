'use client'

import { useSyncExternalStore } from 'react'

/** Shown only on pages at least this many viewports tall, as in the reference. */
export const BACK_TO_TOP_MIN_VIEWPORTS = 2.5

/** Re-checks on resize and whenever the page grows (lazy images, client islands). */
function subscribe(onChange: () => void) {
  const observer = new ResizeObserver(onChange)
  observer.observe(document.body)
  window.addEventListener('resize', onChange)
  return () => {
    observer.disconnect()
    window.removeEventListener('resize', onChange)
  }
}

function isTall() {
  return document.documentElement.scrollHeight >= window.innerHeight * BACK_TO_TOP_MIN_VIEWPORTS
}

/**
 * "Back to top", right-aligned above the footer (SPEC RB-04). The reference
 * adds it from script (r16a.js), so it was not in the markup the footer was
 * ported from.
 *
 * Server-rendered hidden: a short page never flashes it, and with no script
 * the link would only duplicate the browser's own Home key. Clicking scrolls
 * to the top and moves focus to the header's home link, so keyboard users
 * land where they can see; without script, `#main` is the same destination.
 */
export function BackToTop({ label, lang }: { label: string; lang?: string }) {
  const shown = useSyncExternalStore(subscribe, isTall, () => false)

  const toTop = (event: React.MouseEvent<HTMLAnchorElement>) => {
    event.preventDefault()
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' })
    document.querySelector<HTMLElement>('[data-home-link]')?.focus({ preventScroll: true })
  }

  return (
    <div className="rb rb-to-top mx-auto w-full max-w-rb-container px-6" hidden={!shown}>
      <a href="#main" lang={lang} onClick={toTop}>
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M5 12h14M13 6l6 6-6 6" />
        </svg>
        {label}
      </a>
    </div>
  )
}
