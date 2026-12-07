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
    return Object.defineProperty(Object.create(list), 'matches', { value: query.includes('reduce') })
  }
  return () => {
    window.matchMedia = original
  }
}

export const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))
