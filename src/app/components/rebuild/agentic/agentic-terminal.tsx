'use client'

import { useEffect, useRef, type ReactNode } from 'react'
import { prefersReducedMotion } from '../visible-loop'
import { watchVisible } from '../watch-visible'

/** What a later step of the session is: a tool call, a question for the reader, or the agent talking. */
export type SessionStepKind = 'tool' | 'ask' | 'say'

/** One beat of the session: `act` runs `ms` after the previous beat. */
export type SessionBeat =
  | { ms: number; act: 'open' }
  | { ms: number; act: 'type'; chars: number }
  | { ms: number; act: 'typed' }
  | { ms: number; act: 'pend'; step: number }
  | { ms: number; act: 'resolve'; step: number }
  | { ms: number; act: 'show'; step: number }
  | { ms: number; act: 'again' }

/** How long the finished session stays on screen before it plays again. */
export const SESSION_REST_MS = 9000
/** How often a held session checks whether it may carry on. */
export const SESSION_HOLD_MS = 250

/**
 * The reference `r9.js` timeline, beat for beat: the prompt is typed a
 * character at a time (spaces take longer), then each later step appears in
 * turn. A tool call or a question shows pending first, then resolves; the
 * question waits longer, as if for the reader's wallet. `steps` are the later
 * steps that are showing, by their index among all the session's steps (the
 * hidden ones, `.cc-opt` on a small screen, are skipped).
 */
export function sessionPlan(prompt: string, steps: readonly { index: number; kind: SessionStepKind }[]): SessionBeat[] {
  const beats: SessionBeat[] = [{ ms: 400, act: 'open' }]
  for (let n = 1; n <= prompt.length; n++) {
    beats.push({ ms: 22 + (prompt.charAt(n - 1) === ' ' ? 18 : 0), act: 'type', chars: n })
  }
  beats.push({ ms: 350, act: 'typed' })
  for (const { index, kind } of steps) {
    if (kind === 'say') {
      beats.push({ ms: 700, act: 'show', step: index })
    } else {
      beats.push({ ms: 650, act: 'pend', step: index })
      beats.push({ ms: kind === 'ask' ? 1500 : 850, act: 'resolve', step: index })
    }
  }
  beats.push({ ms: SESSION_REST_MS, act: 'again' })
  return beats
}

const kindOf = (step: Element): SessionStepKind =>
  step.classList.contains('cc-t') ? 'tool' : step.classList.contains('cc-ask') ? 'ask' : 'say'

/**
 * The hero's coding-agent session (reference `r9.js`, `[data-cc]`): the
 * prompt types itself, the agent reads the skill, plans the order, asks for
 * the wallet and reports it live, then rests and plays again.
 *
 * The paused state (SPEC RB-09): the session holds while the pointer is over
 * it, and the title bar says so ("Example session · paused", the label in
 * `data-paused` on its `<em>`). It also holds, without saying so, while less
 * than 15% of it is on screen or the tab is hidden. Never plays under
 * `prefers-reduced-motion`, which leaves the finished session.
 *
 * Below the stacked hero the window is capped at 420px and scrolls inside
 * (agentic.css): there the session follows each new step down, until the
 * reader scrolls it themselves.
 *
 * The server renders the finished session, as the reference markup is. The
 * terminal is a picture (`role="img"`) with its own accessible name, so the
 * typing is not announced. The children never re-render, so the beats write
 * the DOM directly, as the reference does, and the cleanup puts the finished
 * session back.
 */
export function AgenticTerminal({ label, lang, children }: { label: string; lang?: 'en'; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const term = ref.current
    if (!term || prefersReducedMotion()) return
    const steps = Array.from(term.querySelectorAll<HTMLElement>('.cc-s'))
    const typeEl = term.querySelector('.cc-type')
    const prompt = typeEl?.textContent ?? ''
    const body = term.querySelector<HTMLElement>('.cc-body')
    /** Set once the reader scrolls the session themselves: it stops following until it plays again. */
    let readerScrolled = false
    const onReader = () => {
      readerScrolled = true
    }
    /**
     * Where the session scrolls inside its window (a phone, where it is capped
     * at 420px), keeps the step that just appeared in view.
     */
    const follow = (step: HTMLElement) => {
      if (!body || readerScrolled || getComputedStyle(body).overflowY !== 'auto') return
      const over = step.getBoundingClientRect().bottom - body.getBoundingClientRect().bottom + 12
      if (over > 0) body.scrollTo({ top: body.scrollTop + over, behavior: 'smooth' })
    }
    let hover = false
    let inView = true
    let timer: ReturnType<typeof setTimeout> | undefined
    let queue: SessionBeat[] = []
    /** The beat waiting on `timer`, and when it is due. */
    let pending: { beat: SessionBeat; due: number } | undefined

    /** Holds the beat already waiting, with the time it had left, so a pause freezes what is on screen. */
    const suspend = () => {
      if (!pending) return
      clearTimeout(timer)
      queue.unshift({ ...pending.beat, ms: Math.max(0, pending.due - Date.now()) })
      pending = undefined
      tick()
    }
    const onEnter = () => {
      hover = true
      term.classList.add('cc-paused')
      suspend()
    }
    const onLeave = () => {
      hover = false
      term.classList.remove('cc-paused')
    }
    const held = () => hover || !inView || document.hidden

    const reset = () => {
      term.classList.add('cc-run')
      steps.forEach((s) => {
        s.classList.add('cc-h')
        s.classList.remove('cc-pend')
      })
      if (typeEl) typeEl.textContent = ''
      readerScrolled = false
      body?.scrollTo({ top: 0 })
    }
    const plan = () => {
      // Read when each run starts, as the reference does: what is hidden depends on the screen size.
      const showing = steps
        .map((s, index) => ({ s, index }))
        .slice(1)
        .filter(({ s }) => getComputedStyle(s).display !== 'none')
        .map(({ s, index }) => ({ index, kind: kindOf(s) }))
      queue = sessionPlan(prompt, showing)
    }
    const apply = (beat: SessionBeat) => {
      switch (beat.act) {
        case 'open':
          steps[0].classList.remove('cc-h')
          steps[0].classList.add('cc-typing')
          break
        case 'type':
          if (typeEl) typeEl.textContent = prompt.slice(0, beat.chars)
          break
        case 'typed':
          steps[0].classList.remove('cc-typing')
          break
        case 'pend':
          steps[beat.step].classList.add('cc-pend')
          steps[beat.step].classList.remove('cc-h')
          follow(steps[beat.step])
          break
        case 'resolve':
          steps[beat.step].classList.remove('cc-pend')
          break
        case 'show':
          steps[beat.step].classList.remove('cc-h')
          follow(steps[beat.step])
          break
        case 'again':
          reset()
          plan()
          break
      }
    }
    const tick = () => {
      if (held()) {
        timer = setTimeout(tick, SESSION_HOLD_MS)
        return
      }
      const beat = queue.shift()
      if (!beat) return
      pending = { beat, due: Date.now() + beat.ms }
      timer = setTimeout(() => {
        pending = undefined
        // Held since it was scheduled (scrolled away, tab hidden): keep it for later.
        if (held()) queue.unshift({ ...beat, ms: 0 })
        else apply(beat)
        tick()
      }, beat.ms)
    }

    term.addEventListener('mouseenter', onEnter)
    term.addEventListener('mouseleave', onLeave)
    body?.addEventListener('touchstart', onReader, { passive: true })
    body?.addEventListener('wheel', onReader, { passive: true })
    const stopWatching = watchVisible(term, (v) => {
      inView = v
      if (!v) suspend()
    })
    reset()
    plan()
    tick()
    return () => {
      clearTimeout(timer)
      stopWatching()
      term.removeEventListener('mouseenter', onEnter)
      term.removeEventListener('mouseleave', onLeave)
      body?.removeEventListener('touchstart', onReader)
      body?.removeEventListener('wheel', onReader)
      term.classList.remove('cc-run', 'cc-paused')
      steps.forEach((s) => s.classList.remove('cc-h', 'cc-pend', 'cc-typing'))
      if (typeEl) typeEl.textContent = prompt
    }
  }, [])

  return (
    <div ref={ref} className="terminal cc" data-cc="" role="img" aria-label={label} lang={lang}>
      {children}
    </div>
  )
}
