import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'
import { describe, expect, it } from 'vitest'

/**
 * Every carousel on the rebuilt pages is a `SwipeRow`, styled once in
 * `carousel.css`. Each page used to carry its own copy of the strip and the
 * cue, and the copies drifted: two card widths, three cue spacings, an arrow
 * that never stopped nudging on two pages, and a native scrollbar on all of
 * them (design QA, 16 Dec 2026).
 */
const dir = join(process.cwd(), 'src/app/components/rebuild')
const shared = readFileSync(join(dir, 'carousel.css'), 'utf8')

function cssFiles(d: string): string[] {
  return readdirSync(d).flatMap((name) => {
    const path = join(d, name)
    if (statSync(path).isDirectory()) return cssFiles(path)
    return name.endsWith('.css') && name !== 'carousel.css' ? [path] : []
  })
}

describe('the shared carousel style', () => {
  it('hides the native scrollbar in every engine and keeps a focus ring', () => {
    expect(shared).toMatch(/\.rb-carousel \{\n {2}scrollbar-width: none;/)
    expect(shared).toMatch(/\.rb-carousel::-webkit-scrollbar \{\n {2}display: none;/)
    expect(shared).toMatch(/\.rb-carousel:focus-visible \{\n {2}outline: 2px solid/)
    // Hidden, not removed: the strip still scrolls.
    expect(shared).not.toMatch(/\.rb-carousel[^{]*\{[^}]*overflow(-x)?: hidden/)
  })

  it('stills the cue arrow under reduced motion', () => {
    const reduced = [...shared.matchAll(/@media \(prefers-reduced-motion: reduce\) \{([^]*?)\n\}/g)]
      .map(([, body]) => body)
      .join('\n')
    expect(reduced).toContain('.rb-swipe-cue .arrow')
  })

  it('is the only carousel style: no page restates the strip, the cue or a scrollbar', () => {
    const restated = cssFiles(dir).flatMap((file) => {
      const css = readFileSync(file, 'utf8')
      return [/r16b?-(swipe-)?cue|r16b-sx|rb-swipe-cue|rb-carousel-row\b/, /scrollbar-width: (thin|auto)/, /r16b?Nudge/]
        .filter((re) => re.test(css))
        .map((re) => `${relative(dir, file)} ${re.source}`)
    })
    expect(restated).toEqual([])
  })

  it('is loaded by the component, so a page that uses SwipeRow needs no carousel CSS', () => {
    expect(readFileSync(join(dir, 'swipe-row.tsx'), 'utf8')).toContain("import './carousel.css'")
  })
})
