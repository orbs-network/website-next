import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const DIR = join(process.cwd(), 'src/app/(ko)/fonts/pretendard')
const css = readFileSync(join(DIR, 'pretendard.css'), 'utf8')
const layout = readFileSync(join(process.cwd(), 'src/app/(ko)/layout.tsx'), 'utf8')

const faces = css.match(/@font-face\s*{[^}]*}/g) ?? []
const slices = faces.filter((f) => f.includes("font-family: 'Pretendard Variable'"))

describe('Pretendard, sliced by Unicode range (SPEC RB-27)', () => {
  it('declares every slice the release ships, each with its own range', () => {
    expect(slices).toHaveLength(92)
    expect(faces).toHaveLength(94) // and the two fallbacks
    for (const face of slices) expect(face).toMatch(/unicode-range:\s*U\+/)
  })

  it('points every slice at a file that is here, and leaves no file unused', () => {
    const urls = slices.map((f) => f.match(/url\(\.\/([^)]+)\)/)?.[1])
    // The site's Hangul subset is declared in its own file, `hangul-site.css` (see `hangul-subset.test.ts`).
    const files = readdirSync(DIR).filter((f) => /^PretendardVariable\.subset\.\d+\.woff2$/.test(f))
    expect(new Set(urls)).toEqual(new Set(files))
  })

  it('names the families the Korean layout asks for', () => {
    expect(new Set(slices.map((f) => f.match(/font-family:\s*'([^']+)'/)?.[1]))).toEqual(
      new Set(['Pretendard Variable'])
    )
    expect(css).toContain("font-family: 'Pretendard Fallback'")
    expect(css).toContain("font-family: 'Pretendard Hangul Fallback'")
    expect(layout).toContain("'Pretendard Variable', 'Pretendard Hangul Fallback', 'Pretendard Fallback'")
  })

  it('is not loaded through next/font, which preloads on every route', () => {
    expect(layout).not.toMatch(/from 'next\/font/)
  })
})
