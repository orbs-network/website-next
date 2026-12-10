/**
 * Makes `prefers-reduced-motion: reduce` match for one story (a `beforeEach`),
 * then restores `matchMedia`. The home's islands read the preference once, on
 * mount, so the stub has to be in place before the story renders.
 */
export function preferReducedMotion() {
  const original = window.matchMedia
  window.matchMedia = (query: string) => {
    const list = original.call(window, query)
    if (!query.includes('prefers-reduced-motion')) return list
    // Listeners still go to the real list, which the stub cannot stand in for.
    return Object.create(list, {
      matches: { value: query.includes('reduce') },
      addEventListener: { value: list.addEventListener.bind(list) },
      removeEventListener: { value: list.removeEventListener.bind(list) },
    })
  }
  return () => {
    window.matchMedia = original
  }
}

export const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))
