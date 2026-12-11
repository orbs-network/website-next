import { createHash } from 'node:crypto'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { rangeCodePoints, siteCodePoints } from '../../../../../scripts/pretendard-site-text.mjs'
import { HANGUL_SITE_FONT } from './hangul-site-font'

const ROOT = process.cwd()
const DIR = join(ROOT, 'src/app/(ko)/fonts/pretendard')
const css = readFileSync(join(DIR, 'hangul-site.css'), 'utf8')
const layout = readFileSync(join(ROOT, 'src/app/(ko)/layout.tsx'), 'utf8')

describe("Pretendard cut to the site's Hangul and symbols (SPEC RB-27)", () => {
  it('holds every Hangul syllable and symbol in the copy: if not, run `npm run subset-hangul` and commit the output', () => {
    const range = rangeCodePoints(css.match(/unicode-range:([^;]+);/)?.[1] ?? '')
    const missing = siteCodePoints(ROOT)
      .filter((n) => !range.has(n))
      .map((n) => String.fromCodePoint(n))
    expect(missing).toEqual([])
  })

  it('takes over the symbol slices a Korean page used to fetch for its arrows', () => {
    const range = rangeCodePoints(css.match(/unicode-range:([^;]+);/)?.[1] ?? '')
    for (const ch of ['→', '←', '↗', '●', '◐']) expect(range.has(ch.codePointAt(0) ?? 0), ch).toBe(true)
  })

  it('is one face of the Pretendard family, pointing at the file the layout preloads', () => {
    expect(css.match(/@font-face/g)).toHaveLength(1)
    expect(css).toContain("font-family: 'Pretendard Variable'")
    expect(css.match(/url\(([^)]+)\)/)?.[1]).toBe(HANGUL_SITE_FONT)
  })

  it('is named by its bytes, alone in `public/fonts/`, and small', () => {
    const bytes = readFileSync(join(ROOT, 'public', HANGUL_SITE_FONT))
    // Cached for a year (`next.config.ts`): new bytes under an old name would never reach a returning reader.
    expect(HANGUL_SITE_FONT).toContain(createHash('sha256').update(bytes).digest('hex').slice(0, 12))
    expect(readdirSync(join(ROOT, 'public/fonts')).filter((f) => f.startsWith('pretendard-hangul-site.'))).toHaveLength(
      1
    )
    // A few hundred syllables, not the whole 2 MB font.
    expect(bytes.length).toBeLessThan(200 * 1024)
  })

  it('is declared after the slices, so the browser tries it first for these syllables', () => {
    const slices = layout.indexOf("import './fonts/pretendard/pretendard.css'")
    const site = layout.indexOf("import './fonts/pretendard/hangul-site.css'")
    expect(slices).toBeGreaterThan(-1)
    expect(site).toBeGreaterThan(slices)
  })

  it('is preloaded by the Korean layout, and only there', () => {
    expect(layout).toMatch(
      /preload\(HANGUL_SITE_FONT, \{ as: 'font', type: 'font\/woff2', crossOrigin: 'anonymous' \}\)/
    )
    for (const other of ['src/app/(en)/layout.tsx', 'src/app/(jp)/layout.tsx'])
      expect(readFileSync(join(ROOT, other), 'utf8')).not.toContain('HANGUL_SITE_FONT')
  })
})
