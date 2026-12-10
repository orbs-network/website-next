'use client'

import { createContext, use, useEffect, useRef, useState, type ReactNode } from 'react'
import type { StringProps } from '../string-props'
import { watchVisible } from '../watch-visible'

/** How often the flow fills one more slice (reference `rv-c.js`). */
export const FLOW_TICK_MS = 1800

/** A plain catalog string and its language, for text the script swaps in. */
type Text = { text: string; lang?: string }

/** The slice the flow is on and the order's total; `k` is null until the first tick. */
const FlowContext = createContext<{ k: number | null; start: number; total: number }>({
  k: null,
  start: 0,
  total: 1,
})

/**
 * The execution flow under the hero, filling its order one slice at a time as
 * the reference's `rv-c.js` does for `[data-rvc-xf]`: from `start` up to
 * `total`, where the status reads "Complete", then round again from 1. The
 * reference loads that script on Overview and Governance but not on
 * Institutional; animating it here was the operator's call.
 *
 * Server-rendered at `start` with the page catalog's own words, which the
 * first tick replaces with the shared templates, as the reference does. Ticks
 * are skipped while the flow is off screen or the tab is hidden, and under
 * reduced motion it never starts. The flow is one `role="img"` with a label,
 * so the changing words are not announced.
 */
export function FlowTicker({
  start,
  total,
  label,
  lang,
  children,
}: {
  start: number
  total: number
  label: string
  lang?: string
  children: ReactNode
}) {
  const ref = useRef<HTMLDivElement>(null)
  const [k, setK] = useState<number | null>(null)

  useEffect(() => {
    const el = ref.current
    if (!el || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let visible = true
    let current = start
    const stopWatching = watchVisible(el, (v) => (visible = v), 0)
    const timer = window.setInterval(() => {
      if (!visible || document.hidden) return
      current = current >= total ? 1 : current + 1
      setK(current)
    }, FLOW_TICK_MS)
    return () => {
      stopWatching()
      window.clearInterval(timer)
    }
  }, [start, total])

  return (
    <FlowContext value={{ k, start, total }}>
      <div ref={ref} className="rvc-xf" role="img" aria-label={label} lang={lang}>
        {children}
      </div>
    </FlowContext>
  )
}

/** "5 of 24": the page's string at first, then `template` with `{k}` and `{n}` filled. */
export function FlowCount({ initial, template }: { initial: StringProps; template: Text }) {
  const { k, total } = use(FlowContext)
  if (k === null) return <b {...initial} />
  return <b lang={template.lang}>{template.text.replace('{k}', String(k)).replace('{n}', String(total))}</b>
}

/** The step under way: "Executing", or "Complete" once every slice is filled. */
export function FlowStatus({
  initial,
  executing,
  complete,
}: {
  initial: StringProps
  executing: Text
  complete: Text
}) {
  const { k, total } = use(FlowContext)
  if (k === null) return <span className="s" {...initial} />
  const now = k === total ? complete : executing
  return (
    <span className="s" lang={now.lang}>
      {now.text}
    </span>
  )
}

/** The progress bar, as wide as the share of slices filled. */
export function FlowBar() {
  const { k, start, total } = use(FlowContext)
  return <i style={{ width: `${(((k ?? start) / total) * 100).toFixed(1)}%` }} />
}
