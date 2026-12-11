/**
 * What the Korean pages' site subset must hold (SPEC RB-27), shared by
 * `subset-pretendard-hangul.mjs`, which builds the font, and
 * `hangul-subset.test.ts`, which fails CI when the copy outgrows it.
 *
 * Collected from the source, not a built site, so CI can check it: every
 * Hangul syllable in a text file under `src/`, plus the symbols there (arrows,
 * `≥`, `◐`) that a Korean page would otherwise fetch a whole Pretendard slice
 * for. HTML entities count, since `&#9679;` renders as `●`.
 */
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'

const TEXT = /\.(tsx?|jsx?|mjs|json|md|mdx)$/

/**
 * Montserrat's latin subset, as next/font serves it: the stack puts Montserrat
 * first, so these never reach Pretendard.
 */
const MONTSERRAT_LATIN = [
  [0x0000, 0x00ff],
  [0x0131, 0x0131],
  [0x0152, 0x0153],
  [0x02bb, 0x02bc],
  [0x02c6, 0x02c6],
  [0x02da, 0x02da],
  [0x02dc, 0x02dc],
  [0x0304, 0x0304],
  [0x0308, 0x0308],
  [0x0329, 0x0329],
  [0x2000, 0x206f],
  [0x20ac, 0x20ac],
  [0x2122, 0x2122],
  [0x2191, 0x2191],
  [0x2193, 0x2193],
  [0x2212, 0x2212],
  [0x2215, 0x2215],
  [0xfeff, 0xfeff],
  [0xfffd, 0xfffd],
]

/**
 * Not symbols a Korean page draws from Pretendard: Hangul jamo (they appear in
 * source only as regex bounds), and the Japanese copy's kana, kanji and
 * fullwidth forms, which reach a Korean page only in the language menu,
 * where the label carries `lang="ja"` and the Japanese stack.
 */
const NOT_SYMBOLS = [
  // `◐` and `└`: Pretendard's slice ranges claim them, but neither the font nor
  // the slices has the glyph (fontTools, Pretendard 1.3.9), so they render from
  // the system font whatever the range says.
  [0x2514, 0x2514],
  [0x25d0, 0x25d0],
  [0x1100, 0x11ff],
  [0x3000, 0x30ff],
  [0x3130, 0x318f],
  [0x4e00, 0x9fff],
  [0xd7b0, 0xd7ff],
  [0xff00, 0xffef],
]

const within = (ranges, n) => ranges.some(([from, to]) => n >= from && n <= to)
const isSyllable = (n) => n >= 0xac00 && n <= 0xd7a3

/** The code points a `unicode-range` list covers. */
export function rangeCodePoints(range) {
  const out = new Set()
  for (const [, from, to] of range.matchAll(/U\+([0-9A-Fa-f]+)(?:-([0-9A-Fa-f]+))?/g)) {
    for (let n = parseInt(from, 16); n <= parseInt(to ?? from, 16); n++) out.add(n)
  }
  return out
}

/** Every code point Pretendard has: the union of its slices' ranges in `pretendard.css`. */
export function pretendardCoverage(root) {
  const css = readFileSync(join(root, 'src/app/(ko)/fonts/pretendard/pretendard.css'), 'utf8')
  return rangeCodePoints([...css.matchAll(/unicode-range:([^;]+);/g)].map(([, r]) => r).join(','))
}

/** The code points the site subset must hold, sorted. */
export function siteCodePoints(root) {
  const pretendard = pretendardCoverage(root)
  const found = new Set()
  const walk = (dir) => {
    for (const name of readdirSync(dir)) {
      const path = join(dir, name)
      if (statSync(path).isDirectory()) walk(path)
      else if (TEXT.test(name)) {
        const text = readFileSync(path, 'utf8').replace(/&#(x[0-9a-f]+|\d+);/gi, (_, n) =>
          String.fromCodePoint(n[0].toLowerCase() === 'x' ? parseInt(n.slice(1), 16) : Number(n))
        )
        for (const ch of text) {
          const n = ch.codePointAt(0)
          if (isSyllable(n) || (pretendard.has(n) && !within(MONTSERRAT_LATIN, n) && !within(NOT_SYMBOLS, n)))
            found.add(n)
        }
      }
    }
  }
  walk(join(root, 'src'))
  return [...found].sort((a, b) => a - b)
}
