import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const ROOT = process.cwd()
const DIR = join(ROOT, 'src/app/(ko)/fonts/pretendard')
const css = readFileSync(join(DIR, 'hangul-site.css'), 'utf8')
const layout = readFileSync(join(ROOT, 'src/app/(ko)/layout.tsx'), 'utf8')

/** Every Hangul syllable in a text file under `src/`, as `scripts/subset-pretendard-hangul.mjs` collects them. */
function siteSyllables(): Set<number> {
  const found = new Set<number>()
  const walk = (dir: string) => {
    for (const name of readdirSync(dir)) {
      const path = join(dir, name)
      if (statSync(path).isDirectory()) walk(path)
      else if (/\.(tsx?|jsx?|mjs|json|md|mdx)$/.test(name))
        for (const [ch] of readFileSync(path, 'utf8').matchAll(/[\uAC00-\uD7A3]/g)) found.add(ch.codePointAt(0) ?? 0)
    }
  }
  walk(join(ROOT, 'src'))
  return found
}

/** The code points a `unicode-range` list covers. */
function covered(range: string): Set<number> {
  const out = new Set<number>()
  for (const [, from, to] of range.matchAll(/U\+([0-9A-F]+)(?:-([0-9A-F]+))?/g)) {
    for (let n = parseInt(from, 16); n <= parseInt(to ?? from, 16); n++) out.add(n)
  }
  return out
}

describe("Pretendard cut to the site's Hangul (SPEC RB-27)", () => {
  it('holds every Hangul syllable in the copy: if not, run `npm run subset-hangul` and commit the output', () => {
    const range = covered(css.match(/unicode-range:([^;]+);/)?.[1] ?? '')
    const missing = [...siteSyllables()].filter((n) => !range.has(n)).map((n) => String.fromCodePoint(n))
    expect(missing).toEqual([])
  })

  it('is one face of the Pretendard family, pointing at its file', () => {
    expect(css.match(/@font-face/g)).toHaveLength(1)
    expect(css).toContain("font-family: 'Pretendard Variable'")
    const file = css.match(/url\(\.\/([^)]+)\)/)?.[1] ?? ''
    expect(file).toBe('PretendardVariable.hangul-site.woff2')
    // A few hundred syllables, not the whole 2 MB font.
    expect(statSync(join(DIR, file)).size).toBeLessThan(200 * 1024)
  })

  it('is declared after the slices, so the browser tries it first for these syllables', () => {
    const slices = layout.indexOf("import './fonts/pretendard/pretendard.css'")
    const site = layout.indexOf("import './fonts/pretendard/hangul-site.css'")
    expect(slices).toBeGreaterThan(-1)
    expect(site).toBeGreaterThan(slices)
  })
})
