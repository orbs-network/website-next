'use client'

import { useEffect, useRef, type ReactNode } from 'react'
import type { StringProps } from '../string-props'
import { StepNav } from '../step-nav'
import { useStepWalk } from '../use-step-walk'
import { prefersReducedMotion } from '../visible-loop'
import { watchVisible } from '../watch-visible'

export interface FlowStep {
  who: StringProps
  title: StringProps
  body: StringProps
}

/**
 * "Cosigned oracle verification": the diagram (`children`, the wide and the
 * tall `svg.sg`) over the four steps it draws.
 *
 * The steps walk with the scroll (reference `r16a.js`, which takes over the
 * `[data-ip-cycle]` box on this page and stops `inner.js` cycling it): the
 * current step is the one the reader has scrolled to, and clicking a step,
 * Enter or Space on it, or the Previous / Next bar jumps to it (on a phone,
 * scrolling the diagram into view, as dSPOT's `SignWalk` does). The diagram
 * follows the current step (reference `r10.js`, `[data-r10-follow]`), except
 * under `prefers-reduced-motion`, where it stays whole; its animations pause
 * while it is off screen.
 *
 * Rendered with no step lit and the diagram whole, as the reference markup is.
 */
export function VerifyWalk({
  steps,
  prev,
  next,
  children,
}: {
  steps: readonly FlowStep[]
  prev: { text: string; lang?: 'en' }
  next: { text: string; lang?: 'en' }
  children: ReactNode
}) {
  const listRef = useRef<HTMLDivElement>(null)
  const diagramRef = useRef<HTMLDivElement>(null)
  // On a phone a jump scrolls to the diagram, not the step, so the reader sees it change.
  const { k, live, float, go, stepProps, slot } = useStepWalk(listRef, steps.length, diagramRef)

  useEffect(() => {
    const box = diagramRef.current
    if (!box) return
    const stops = Array.from(box.querySelectorAll('svg.sg')).map((svg) =>
      watchVisible(svg, (v) => svg.classList.toggle('r10-off', !v), 0.08)
    )
    return () => stops.forEach((stop) => stop())
  }, [])

  useEffect(() => {
    const box = diagramRef.current
    if (!box || k < 0 || prefersReducedMotion()) return
    box.querySelectorAll('svg.sg').forEach((svg) => svg.setAttribute('data-step', String(k)))
  }, [k])

  return (
    <>
      <div ref={diagramRef} className="r10-vf" data-r10-follow=".ip-flow > div" data-pauses-itself="">
        {children}
      </div>
      <div
        ref={listRef}
        className={live ? 'ip-flow r16-steps-on' : 'ip-flow'}
        data-ip-cycle=".ip-flow > div"
        data-ms="2400"
      >
        {steps.map((step, i) => (
          <div
            key={i}
            className={[i === k && 'on', live && 'r23-step'].filter(Boolean).join(' ') || undefined}
            {...stepProps(i)}
          >
            <span className="n">{String(i + 1).padStart(2, '0')}</span>
            <span className="who" {...step.who} />
            <h4 {...step.title} />
            <p {...step.body} />
          </div>
        ))}
      </div>
      {live ? (
        <div ref={slot} className={float ? 'r23-slot r23-held' : 'r23-slot'}>
          <StepNav at={Math.max(0, k)} count={steps.length} float={float} prev={prev} next={next} go={go} />
        </div>
      ) : null}
    </>
  )
}
