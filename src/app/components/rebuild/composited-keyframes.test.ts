import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'
import { describe, expect, it } from 'vitest'

/**
 * SPEC RB-27: animate only transform and opacity. Those two the compositor runs
 * on its own; anything else (box-shadow, width, colour, a stroke) costs a
 * main-thread frame every vsync for as long as the loop runs, and the header
 * menu answers a pointer behind those frames (`scripts/measure-home-perf.mjs`).
 */
const COMPOSITED = new Set(['transform', 'translate', 'scale', 'rotate', 'opacity', 'offset'])
// Not animated properties: per-keyframe settings.
const SETTINGS = new Set(['animation-timing-function', 'animation-composition'])

/**
 * The five line-drawing loops, which move `stroke-dashoffset` along an SVG path.
 * No transform can reproduce a dash travelling along a curve, so they stay, as
 * the documented exception: each is short, small, and paused off screen by
 * `PauseLoopsOffScreen`. The list can only shrink; a new entry needs the same case.
 */
const EXCEPTIONS: Record<string, string[]> = {
  'rbh-hgFlow': ['stroke-dashoffset'],
  'rbh-chDraw': ['stroke-dashoffset'],
  'rba-r10Comet': ['stroke-dashoffset'],
  'rbs-rvbDraw': ['stroke-dashoffset'],
  'rbi-r13-axis': ['stroke-dashoffset'],
}

const ROOT = process.cwd()

function sources(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name)
    if (statSync(path).isDirectory()) return sources(path)
    if (/\.(test|stories)\.tsx?$/.test(name)) return []
    return /\.(css|tsx?)$/.test(name) ? [path] : []
  })
}

/** Every `@keyframes` block in `src/`, with the properties its frames set. */
function keyframes(): { name: string; where: string; props: string[] }[] {
  const found: { name: string; where: string; props: string[] }[] = []
  for (const file of sources(join(ROOT, 'src'))) {
    const text = readFileSync(file, 'utf8')
    for (const m of text.matchAll(/@keyframes\s+([\w-]+)\s*\{/g)) {
      let end = (m.index ?? 0) + m[0].length
      for (let depth = 1; depth > 0; end++) depth += text[end] === '{' ? 1 : text[end] === '}' ? -1 : 0
      const body = text.slice((m.index ?? 0) + m[0].length, end - 1)
      const props = [...new Set([...body.matchAll(/([\w-]+)\s*:/g)].map(([, p]) => p))].filter((p) => !SETTINGS.has(p))
      const line = text.slice(0, m.index).split('\n').length
      found.push({ name: m[1], where: `${relative(ROOT, file)}:${line}`, props })
    }
  }
  return found
}

describe('keyframes animate only transform and opacity (SPEC RB-27)', () => {
  const all = keyframes()

  it('finds the keyframes', () => {
    expect(all.length).toBeGreaterThan(40)
  })

  it('animates nothing the compositor cannot run alone, outside the named exceptions', () => {
    const offending = all
      .map(({ name, where, props }) => ({
        where: `${where} ${name}`,
        props: props.filter((p) => !COMPOSITED.has(p) && !(EXCEPTIONS[name] ?? []).includes(p)),
      }))
      .filter(({ props }) => props.length > 0)
    expect(offending).toEqual([])
  })

  it('names only exceptions that still exist and still need it', () => {
    const stale = Object.entries(EXCEPTIONS).filter(([name, allowed]) => {
      const frames = all.filter((k) => k.name === name)
      return frames.length === 0 || !allowed.every((p) => frames.some((k) => k.props.includes(p)))
    })
    expect(stale.map(([name]) => name)).toEqual([])
  })
})
