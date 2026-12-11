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
 * Server-rendered running, so a page looks the same before script. Reduced
 * motion is each page's CSS: those loops never start, so there is nothing to
 * find. Re-scanned on every client navigation, since the shell that mounts
 * this outlives the page, and once more after client components have started
 * their own loops.
 */
export function PauseLoopsOffScreen() {
  const pathname = usePathname()

  useEffect(() => {
    const main = document.getElementById('main')
    if (!main || !('IntersectionObserver' in window) || !document.getAnimations) return

    const targets = new Set<Element>()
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
    const sync = (el: Element) => (document.hidden || !onScreen.get(el) ? pause(el) : resume(el))

    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          onScreen.set(entry.target, entry.isIntersecting)
          sync(entry.target)
        }
      },
      { threshold: 0 }
    )
    const scan = () => {
      for (const animation of document.getAnimations()) {
        const target = animation.effect instanceof KeyframeEffect ? animation.effect.target : null
        if (!target || targets.has(target) || !main.contains(target)) continue
        if (animation.effect?.getTiming().iterations !== Infinity) continue
        targets.add(target)
        io.observe(target)
      }
    }
    scan()
    const rescan = window.setTimeout(scan, 2000)
    const onVisibility = () => targets.forEach(sync)
    document.addEventListener('visibilitychange', onVisibility)

    return () => {
      window.clearTimeout(rescan)
      io.disconnect()
      document.removeEventListener('visibilitychange', onVisibility)
      targets.forEach((el) => el.classList.remove(OFF_SCREEN_CLASS))
    }
  }, [pathname])

  return null
}
