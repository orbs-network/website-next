'use client'

import { useEffect, useRef, useState, type AnimationEvent, type CSSProperties, type ReactNode } from 'react'
import { watchVisible } from '../watch-visible'

/** A catalog string for an attribute or a button, with its language (#103). */
export interface ReelText {
  text: string
  lang?: 'en'
}

/** The query governance.css gates the live layout on (its inverse). */
const REDUCE = '(prefers-reduced-motion: reduce)'

/** The progress bar's fill, in governance.css; its end moves the reel on. */
const FILL = 'rbg-fill'

/**
 * The hero's proposal reel (reference `rv-c.js`, `[data-rvc-oips]`): OIP-1 to
 * OIP-11, one at a time, each for `OIP_DWELL_MS` while its bar fills, then the
 * next, round again after the eleventh. The bars choose a proposal; Prev, Next
 * and Pause sit under them.
 *
 * It holds, as the reference does, while the pointer is over the bars or
 * keyboard focus is inside it (the counter then reads "Paused · 3 / 11"),
 * while it is off screen, while the tab is hidden, and after Pause. The fill
 * is a CSS animation on a transform, so the compositor runs it at full frame
 * rate and holding is `animation-play-state`; the main thread only works when
 * the proposal changes.
 *
 * The server renders the live layout with OIP-1 showing; governance.css gates
 * that layout on `prefers-reduced-motion: no-preference`, so it is there from
 * first paint with no shift. Under reduced motion the CSS shows the reference's
 * static list of all eleven instead, and this stands still, following the
 * preference if it changes while the page is open. Changes are announced
 * only once the reader has moved the reel themselves.
 */
export function OipReel({
  label,
  heading,
  items,
  choose,
  show,
  previous,
  next,
  pause,
  play,
  pausedPrefix,
  foot,
}: {
  label: ReelText
  heading: ReactNode
  /** Each proposal's content: the number, status and month, the title, the summary. */
  items: readonly ReactNode[]
  choose: ReelText
  /** The bars' accessible names, "Show OIP-n". */
  show: readonly ReelText[]
  previous: { label: ReelText; text: ReelText }
  next: { label: ReelText; text: ReelText }
  pause: ReelText
  play: ReelText
  pausedPrefix: ReelText
  foot: ReactNode
}) {
  const ref = useRef<HTMLDivElement>(null)
  const progRef = useRef<HTMLDivElement>(null)
  const n = items.length
  const [at, setAt] = useState(0)
  /** Bumped on every change, so the running bar's fill starts again from empty. */
  const [cycle, setCycle] = useState(0)
  const [motion, setMotion] = useState(false)
  const [hover, setHover] = useState(false)
  const [focus, setFocus] = useState(false)
  const [seen, setSeen] = useState(false)
  const [tabHidden, setTabHidden] = useState(false)
  const [userPaused, setUserPaused] = useState(false)
  const [announce, setAnnounce] = useState(false)

  // Follows the motion preference while the page is open, as the CSS does: the
  // live layout and the static list swap on a change, so the reel must too.
  useEffect(() => {
    const query = window.matchMedia(REDUCE)
    const sync = () => setMotion(!query.matches)
    sync()
    query.addEventListener('change', sync)
    return () => query.removeEventListener('change', sync)
  }, [])

  useEffect(() => {
    const el = ref.current
    const prog = progRef.current
    if (!el || !prog || !motion) return
    const stopWatching = watchVisible(el, setSeen, 0)
    const onVisibility = () => setTabHidden(document.hidden)
    onVisibility()
    document.addEventListener('visibilitychange', onVisibility)
    const onEnter = (e: PointerEvent) => {
      if (e.pointerType === 'mouse') setHover(true)
    }
    const onLeave = () => setHover(false)
    prog.addEventListener('pointerenter', onEnter)
    prog.addEventListener('pointerleave', onLeave)
    return () => {
      stopWatching()
      document.removeEventListener('visibilitychange', onVisibility)
      prog.removeEventListener('pointerenter', onEnter)
      prog.removeEventListener('pointerleave', onLeave)
      setHover(false)
      setSeen(false)
    }
  }, [motion])

  const go = (k: number) => {
    setAt(((k % n) + n) % n)
    setCycle((c) => c + 1)
  }
  /** A change the reader asked for: from now on, changes are announced. */
  const pick = (k: number) => {
    setAnnounce(true)
    go(k)
  }
  const onFillEnd = (e: AnimationEvent) => {
    if (e.animationName.endsWith(FILL)) go(at + 1)
  }

  const held = hover || focus || !seen || tabHidden || userPaused
  const className = ['rvc-oips', 'live', (hover || focus) && 'paused', motion && held && 'held']
    .filter(Boolean)
    .join(' ')
  const toggle = userPaused ? play : pause

  return (
    <div
      ref={ref}
      className={className}
      data-rvc-oips=""
      role="region"
      aria-roledescription="carousel"
      aria-label={label.text}
      lang={label.lang}
      onFocus={(e) => setFocus(motion && e.target.matches(':focus-visible'))}
      onBlur={() => setFocus(false)}
    >
      <div className="hd">
        {heading}
        <span className="ct" aria-hidden="true" data-paused={pausedPrefix.text} lang={pausedPrefix.lang}>
          <b>{at + 1}</b> / {n}
        </span>
      </div>
      <ol className="reel" aria-live={motion && !announce ? 'off' : 'polite'}>
        {items.map((item, j) => (
          <li
            key={j}
            data-n={j + 1}
            className={j === at ? 'on' : undefined}
            aria-hidden={motion ? j !== at : undefined}
          >
            {item}
          </li>
        ))}
      </ol>
      <div ref={progRef} className="prog" role="group" aria-label={choose.text} lang={choose.lang}>
        {show.map((s, j) => (
          <button
            key={j}
            type="button"
            aria-label={s.text}
            lang={s.lang}
            aria-current={j === at}
            onClick={() => pick(j)}
          >
            {j === at && motion ? (
              <i key={`run-${cycle}`} className="run" onAnimationEnd={onFillEnd} />
            ) : (
              <i style={j < at ? ({ '--p': 1 } as CSSProperties) : undefined} />
            )}
          </button>
        ))}
      </div>
      <div className="r7-ctl">
        <button
          type="button"
          data-oip-prev=""
          aria-label={previous.label.text}
          lang={previous.label.lang}
          onClick={() => pick(at - 1)}
        >
          <span lang={previous.text.lang}>{previous.text.text}</span>
        </button>
        <button
          type="button"
          data-oip-pause=""
          aria-pressed={userPaused}
          lang={toggle.lang}
          onClick={() => setUserPaused((p) => !p)}
        >
          {toggle.text}
        </button>
        <button
          type="button"
          data-oip-next=""
          aria-label={next.label.text}
          lang={next.label.lang}
          onClick={() => pick(at + 1)}
        >
          <span lang={next.text.lang}>{next.text.text}</span>
        </button>
      </div>
      <div className="ft">{foot}</div>
    </div>
  )
}
