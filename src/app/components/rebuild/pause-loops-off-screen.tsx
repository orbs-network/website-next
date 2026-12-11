'use client'

import { usePathname } from 'next/navigation'
import { useEffect } from 'react'

/** The class that pauses an element's CSS animations, its pseudo-elements' included (globals.css). */
export const OFF_SCREEN_CLASS = 'rb-off'

/** An element's own animations, its `::before` and `::after` included; not its children's. */
function ownAnimations(el: Element): Animation[] {
  return el.getAnimations({ subtree: true }).filter((a) => a.effect instanceof KeyframeEffect && a.effect.target === el)
}

/**
 * A block that already pauses its own loops off screen (the brand-assets orbit,
 * the institutional mesh, the agentic diagrams), and is left to do so. Two
 * pausers on one set of loops disagree: this would give a child back time its
 * parent, paused by the component, never got, and the orbit's counter-rotating
 * wordmarks would tilt.
 */
export const PAUSES_ITSELF = 'data-pauses-itself'

const isLoop = (a: Animation) => a.effect?.getTiming().iterations === Infinity

/**
 * What is watched to decide whether a loop is on screen: the closest ancestor
 * its animation cannot move. Not the element itself: a loop that carries it
 * out of view (a dot dropping down a wire) would be paused out there, never
 * reach the iteration that brings it back, and leave its diagram empty. Not an
 * SVG child either, whose box follows the shapes inside it, nor an ancestor
 * that loops itself.
 */
export function watchBox(el: Element, main: Element): Element {
  for (let p = el.parentElement; p && p !== main; p = p.parentElement) {
    if (p instanceof SVGElement && !(p instanceof SVGSVGElement)) continue
    if (ownAnimations(p).some(isLoop)) continue
    return p
  }
  return el
}

/**
 * Pauses every looping CSS animation in `<main>` while it is off screen or
 * the tab is hidden (SPEC RB-26), each element by itself: a diagram half on
 * screen keeps moving where it can be seen.
 *
 * Pausing one element of a set that runs in step (a line drawing while its
 * dot pops) would leave it behind the others, so on the way back it is given
 * the time it was held and rejoins them where it would have been. Only time
 * this held it: a loop the page itself had paused (the governance reel's
 * hold, a marquee under the pointer) is left exactly where the page put it.
 *
 * One observer for the page, finding the loops from the browser's own list of
 * running animations, rather than a wrapper per animated section: the
 * reference runs its loops for the life of the page, and a wrapper only covers
 * the sections someone remembered to wrap. A loop the compositor cannot run
 * alone costs a main-thread frame every vsync even out of sight (RB-27).
 *
 * Loops already running are found on mount; any that start later (a client
 * component mounting, a reveal on scroll, reduced motion switched off) are
 * found by their `animationstart`. Server-rendered running, so a page looks
 * the same before script. Re-run on every client navigation, since the shell
 * that mounts this outlives the page.
 */
export function PauseLoopsOffScreen() {
  const pathname = usePathname()

  useEffect(() => {
    const main = document.getElementById('main')
    if (!main || !('IntersectionObserver' in window) || !document.getAnimations) return

    const tracked = new Set<Element>()
    /** Each watched box and the looping elements it decides for. */
    const boxes = new Map<Element, Set<Element>>()
    const boxOf = new Map<Element, Element>()
    const onScreen = new Map<Element, boolean>()
    /** When this paused each animation, for those the page had running. */
    const heldSince = new WeakMap<Animation, number>()

    const pause = (el: Element) => {
      if (el.classList.contains(OFF_SCREEN_CLASS)) return
      const now = performance.now()
      for (const a of ownAnimations(el)) if (a.playState === 'running') heldSince.set(a, now)
      el.classList.add(OFF_SCREEN_CLASS)
    }
    const resume = (el: Element) => {
      if (!el.classList.contains(OFF_SCREEN_CLASS)) return
      el.classList.remove(OFF_SCREEN_CLASS)
      const now = performance.now()
      // Reading the animations flushes style, so they are running again before they are moved on.
      for (const a of ownAnimations(el)) {
        const since = heldSince.get(a)
        heldSince.delete(a)
        if (since === undefined || a.playState !== 'running' || a.currentTime === null) continue
        a.currentTime = Number(a.currentTime) + (now - since)
      }
    }
    const sync = (el: Element) => {
      const box = boxOf.get(el)
      // Not yet reported on: the observer's first callback will decide.
      if (!box || !onScreen.has(box)) return
      if (document.hidden || !onScreen.get(box)) pause(el)
      else resume(el)
    }

    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          onScreen.set(entry.target, entry.isIntersecting)
          boxes.get(entry.target)?.forEach(sync)
        }
      },
      { threshold: 0 }
    )
    const track = (el: Element) => {
      if (tracked.has(el) || !main.contains(el) || el.closest(`[${PAUSES_ITSELF}]`)) return
      if (!ownAnimations(el).some(isLoop)) return
      tracked.add(el)
      const box = watchBox(el, main)
      boxOf.set(el, box)
      const members = boxes.get(box)
      if (members) {
        members.add(el)
        sync(el)
      } else {
        boxes.set(box, new Set([el]))
        io.observe(box)
      }
    }

    for (const animation of document.getAnimations()) {
      const target = animation.effect instanceof KeyframeEffect ? animation.effect.target : null
      if (target && isLoop(animation)) track(target)
    }
    const onStart = (event: AnimationEvent) => {
      if (event.target instanceof Element) track(event.target)
    }
    const onVisibility = () => tracked.forEach(sync)
    document.addEventListener('animationstart', onStart, true)
    document.addEventListener('visibilitychange', onVisibility)

    return () => {
      io.disconnect()
      document.removeEventListener('animationstart', onStart, true)
      document.removeEventListener('visibilitychange', onVisibility)
      tracked.forEach((el) => el.classList.remove(OFF_SCREEN_CLASS))
    }
  }, [pathname])

  return null
}
