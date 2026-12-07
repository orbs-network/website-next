'use client'

import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'

/**
 * The coding-agents terminal (SPEC RB-05): one tab per agent, each panel a
 * setup snippet and a sample run.
 *
 * WAI-ARIA tabs with automatic activation: the panels are already rendered,
 * so selecting on focus costs nothing. Only the selected tab is in the tab
 * order (roving tabindex); Arrow Left/Right move and wrap, Home and End jump.
 * The reference switched on click only, with every tab a tab stop.
 *
 * The panels are server-rendered nodes passed in, so the snippets and the
 * catalog stay on the server; this only decides which one shows.
 */

export type AgentTab = {
  id: string
  label: ReactNode
  /** Set when the label's language differs from the page's (#103). */
  lang?: string
  panel: ReactNode
}

export function AgentTabs({
  label,
  labelLang,
  locale,
  tabs,
}: {
  label: string
  labelLang?: string
  /** The page's language: each tab states its own, so the list's `lang` (for its label) cannot leak onto them. */
  locale: string
  tabs: AgentTab[]
}) {
  const [selected, setSelected] = useState(0)
  const buttons = useRef<(HTMLButtonElement | null)[]>([])
  const base = useId()

  const select = (index: number) => {
    setSelected(index)
    buttons.current[index]?.focus()
  }

  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const last = tabs.length - 1
    const next =
      event.key === 'ArrowRight'
        ? index === last
          ? 0
          : index + 1
        : event.key === 'ArrowLeft'
          ? index === 0
            ? last
            : index - 1
          : event.key === 'Home'
            ? 0
            : event.key === 'End'
              ? last
              : null
    if (next === null) return
    event.preventDefault()
    select(next)
  }

  return (
    <div className="terminal agent-term">
      <div className="tb">
        <i />
        <i />
        <i />
        <div className="agent-tabs" role="tablist" aria-label={label} lang={labelLang}>
          {tabs.map((tab, i) => (
            <button
              key={tab.id}
              ref={(el) => {
                buttons.current[i] = el
              }}
              id={`${base}-tab-${tab.id}`}
              className="code-tab"
              type="button"
              role="tab"
              aria-selected={i === selected}
              aria-controls={`${base}-panel-${tab.id}`}
              tabIndex={i === selected ? 0 : -1}
              lang={tab.lang ?? locale}
              onClick={() => setSelected(i)}
              onKeyDown={(event) => onKeyDown(event, i)}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>
      {tabs.map((tab, i) => (
        <div
          key={tab.id}
          id={`${base}-panel-${tab.id}`}
          className={i === selected ? 'code-panel on' : 'code-panel'}
          role="tabpanel"
          aria-labelledby={`${base}-tab-${tab.id}`}
          hidden={i !== selected}
        >
          {tab.panel}
        </div>
      ))}
    </div>
  )
}

/** The words a copy button needs, each with its language when it differs from the page's. */
export type CopyLabels = {
  /** Visible, at rest. */
  copy: string
  /** The button's accessible name. */
  label: string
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
 * A snippet's copy button. The result is shown on the button and announced
 * through a polite live region beside it, since the button's accessible name
 * stays "Copy snippet" and a screen reader would not otherwise hear it change.
 */
export function CopyButton({ text, labels }: { text: string; labels: CopyLabels }) {
  const [state, setState] = useState<CopyState>('idle')
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)

  useEffect(() => () => clearTimeout(timer.current), [])

  const finish = (ok: boolean) => {
    setState(ok ? 'copied' : 'failed')
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setState('idle'), RESET_MS)
  }

  const onClick = () => {
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(
        () => finish(true),
        (error: unknown) => {
          console.warn('[copy] clipboard refused', error)
          finish(legacyCopy(text))
        }
      )
    } else {
      finish(legacyCopy(text))
    }
  }

  const shown = state === 'copied' ? 'copied' : state === 'failed' ? 'failed' : 'copy'
  const announced = state === 'copied' ? 'announceCopied' : state === 'failed' ? 'announceFailed' : null
  const langs = labels.langs ?? {}

  return (
    <>
      <button
        className={state === 'copied' ? 'ag-copy done' : 'ag-copy'}
        type="button"
        aria-label={labels.label}
        lang={langs.label}
        onClick={onClick}
      >
        <svg viewBox="0 0 16 16" aria-hidden="true">
          <rect x="5" y="5" width="8.5" height="8.5" rx="1" />
          <path d="M3 10.5V3.5a1 1 0 011-1h6.5" />
        </svg>
        <span lang={langs[shown]}>{labels[shown]}</span>
      </button>
      <span className="sr-only" aria-live="polite" lang={announced ? langs[announced] : undefined}>
        {announced ? labels[announced] : ''}
      </span>
    </>
  )
}
