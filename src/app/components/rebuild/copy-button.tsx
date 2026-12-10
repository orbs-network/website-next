'use client'

import { useEffect, useRef, useState } from 'react'

/** The words a copy button needs, each with its language when it differs from the page's. */
export type CopyLabels = {
  /** Visible, at rest. */
  copy: string
  /** The button's accessible name, when it should say more than the visible word. */
  label?: string
  /** Visible after a copy. */
  copied: string
  /** Visible when the clipboard refused. */
  failed: string
  /** Announced after a copy. */
  announceCopied: string
  /** Announced when the clipboard refused. */
  announceFailed: string
  langs?: Partial<Record<Exclude<keyof CopyLabels, 'langs'>, string>>
}

type CopyState = 'idle' | 'copied' | 'failed'

/** How long the confirmation stays before the button reads "Copy" again (the reference's 1.8s). */
const RESET_MS = 1800

/** For a page served without a secure context, or a browser that refuses the async API. */
function legacyCopy(text: string): boolean {
  // `select()` moves focus into the textarea; put it back, or the next Tab starts from the top.
  const focused = document.activeElement instanceof HTMLElement ? document.activeElement : null
  const area = document.createElement('textarea')
  area.value = text
  area.setAttribute('readonly', '')
  area.style.cssText = 'position:fixed;top:-1000px;opacity:0'
  document.body.appendChild(area)
  area.select()
  let ok = false
  try {
    // Deprecated, and still the only synchronous fallback there is.
    ok = document.execCommand('copy')
  } catch (error) {
    console.warn('[copy] execCommand failed', error)
  }
  area.remove()
  focused?.focus({ preventScroll: true })
  return ok
}

/**
 * Puts `text` on the clipboard: the async API in a secure context, falling back
 * to `execCommand` when that is missing or refuses. Resolves whether it worked.
 */
export function copyText(text: string): Promise<boolean> {
  if (!navigator.clipboard || !window.isSecureContext) return Promise.resolve(legacyCopy(text))
  return navigator.clipboard.writeText(text).then(
    () => true,
    (error: unknown) => {
      console.warn('[copy] clipboard refused', error)
      return legacyCopy(text)
    }
  )
}

/**
 * A snippet's copy button, shared by the rebuilt pages. The result is shown on
 * the button and announced through a polite live region beside it, since a
 * screen reader would not otherwise hear the button's text change.
 *
 * `className` is the page's button class (the home's terminal uses `ag-copy`
 * with an icon; dPERPS's code card uses a plain `copy-btn`).
 */
export function CopyButton({
  text,
  labels,
  className = 'ag-copy',
  icon = true,
}: {
  text: string
  labels: CopyLabels
  className?: string
  icon?: boolean
}) {
  const [state, setState] = useState<CopyState>('idle')
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)

  useEffect(() => () => clearTimeout(timer.current), [])

  const finish = (ok: boolean) => {
    setState(ok ? 'copied' : 'failed')
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setState('idle'), RESET_MS)
  }

  const onClick = () => {
    void copyText(text).then(finish)
  }

  const shown = state === 'copied' ? 'copied' : state === 'failed' ? 'failed' : 'copy'
  const announced = state === 'copied' ? 'announceCopied' : state === 'failed' ? 'announceFailed' : null
  const langs = labels.langs ?? {}

  return (
    <>
      <button
        className={state === 'copied' ? `${className} done` : className}
        type="button"
        aria-label={labels.label}
        lang={labels.label ? langs.label : undefined}
        onClick={onClick}
      >
        {icon && (
          <svg viewBox="0 0 16 16" aria-hidden="true">
            <rect x="5" y="5" width="8.5" height="8.5" rx="1" />
            <path d="M3 10.5V3.5a1 1 0 011-1h6.5" />
          </svg>
        )}
        <span lang={langs[shown]}>{labels[shown]}</span>
      </button>
      <span className="sr-only" aria-live="polite" lang={announced ? langs[announced] : undefined}>
        {announced ? labels[announced] : ''}
      </span>
    </>
  )
}
