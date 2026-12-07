'use client'

import { useRef, useState, type KeyboardEvent } from 'react'

/** The tab a key moves to from `index`, or `null` when the key is not a tab key. */
export function nextTabIndex(key: string, index: number, count: number): number | null {
  const last = count - 1
  if (key === 'ArrowRight') return index === last ? 0 : index + 1
  if (key === 'ArrowLeft') return index === 0 ? last : index - 1
  if (key === 'Home') return 0
  if (key === 'End') return last
  return null
}

/**
 * Selection and keyboard handling for a WAI-ARIA tab list with automatic
 * activation, shared by the rebuilt pages' code tabs. Only the selected tab is
 * in the tab order (roving tabindex); Arrow Left/Right move and wrap, Home and
 * End jump, and moving selects.
 */
export function useRovingTabs(count: number) {
  const [selected, setSelected] = useState(0)
  const buttons = useRef<(HTMLButtonElement | null)[]>([])

  const buttonRef = (index: number) => (el: HTMLButtonElement | null) => {
    buttons.current[index] = el
  }

  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const next = nextTabIndex(event.key, index, count)
    if (next === null) return
    event.preventDefault()
    setSelected(next)
    buttons.current[next]?.focus()
  }

  return { selected, setSelected, buttonRef, onKeyDown }
}
