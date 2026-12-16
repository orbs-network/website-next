'use client'

import { useRef, type ReactNode } from 'react'
import type { StringProps } from '../string-props'
import { StepNav } from '../step-nav'
import { useStepWalk } from '../use-step-walk'

export { walkIndex } from '../use-step-walk'

export interface SignStep {
  kicker: StringProps
  title: StringProps
  body: StringProps
}

/** The signed-order window's classes at step `k` (-1: before the script, the finished state). */
export function signWindowClass(k: number): string {
  return ['rvb-signwin', k >= 0 && 'play', (k < 0 || k >= 1) && 's2', (k < 0 || k >= 2) && 's3']
    .filter(Boolean)
    .join(' ')
}

/**
 * "How signing works": three steps beside the signed order they build up
 * (reference `r16a.js`, which takes over the `[data-rvb-sign]` window on this
 * page). On a wide screen the step follows the scroll position; clicking a
 * step, Enter or Space on it, or the Previous / Next bar under the list jumps
 * to it and holds it until the reader scrolls on. On a phone, where the window
 * sits under the steps, the scroll does not drive it: it starts at the first
 * step, and a pick or the bar moves it and scrolls the window into view, with
 * the bar, which stays in place under the window rather than floating. The
 * window shows the order, then the execution line, then the contract's check,
 * as the step advances.
 *
 * Rendered finished (all three stages shown) by the server, as the reference
 * markup is; the steps become controls and the bar appears once this runs.
 */
export function SignWalk({
  steps,
  windowLabel,
  windowLang,
  prev,
  next,
  children,
}: {
  steps: readonly SignStep[]
  /** The window's accessible name: it is a picture (`role="img"`) of the order. */
  windowLabel: string
  windowLang?: 'en'
  prev: { text: string; lang?: 'en' }
  next: { text: string; lang?: 'en' }
  /** The window's contents. */
  children: ReactNode
}) {
  const listRef = useRef<HTMLOListElement>(null)
  const windowRef = useRef<HTMLDivElement>(null)
  // On a phone the order sits below the steps, so the scroll would walk to the last step before
  // it is on screen: there the walk starts at the first step and moves when the reader asks.
  // The bar stays under the order rather than floating: the section has text all the way down,
  // and a floating bar covered it (design QA, 16 Dec).
  const { k, live, go, stepProps, slot } = useStepWalk(listRef, steps.length, windowRef, {
    narrowFollowsScroll: false,
    floats: false,
  })

  // Before the script runs, the first step is lit and every stage is shown (the reference markup).
  const on = k < 0 ? 0 : k
  const at = Math.max(0, k)
  return (
    <div className="rvb-sign">
      <div className="r23-col">
        {/*
          Once the steps are buttons they are no longer list items, so the list
          role goes with them: an `<ol>` of buttons is a broken list (axe `list`).
          Before the script runs it is the reference's plain ordered list.
        */}
        <ol
          ref={listRef}
          className={live ? 'rvb-steps r16-steps-on' : 'rvb-steps'}
          id="rvbSteps"
          role={live ? 'none' : undefined}
        >
          {steps.map((s, i) => (
            <li
              key={i}
              data-n={i + 1}
              className={[i === on && 'on', live && 'r23-step'].filter(Boolean).join(' ') || undefined}
              {...stepProps(i)}
            >
              <span className="k" {...s.kicker} />
              <h4 {...s.title} />
              <p {...s.body} />
            </li>
          ))}
        </ol>
        {live ? (
          <div ref={slot} className="r23-slot">
            <StepNav at={at} count={steps.length} float={false} prev={prev} next={next} go={go} />
          </div>
        ) : null}
      </div>
      <div
        ref={windowRef}
        className={signWindowClass(k)}
        role="img"
        aria-label={windowLabel}
        lang={windowLang}
        data-r16-sign="#rvbSteps"
      >
        {children}
      </div>
    </div>
  )
}
