import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { expect } from 'storybook/test'

/**
 * The rebuild's colour tokens (SPEC RB-02), checked in a real browser.
 *
 * Two things are asserted. The values equal Appendix E, the reference's
 * computed colours, so a token cannot drift from the design without the
 * test saying so. And the pairs that are TEXT read at 4.5:1 or better, in both
 * themes.
 *
 * The reference itself ships two text pairs below 4.5:1. They are in `KNOWN`
 * with the ratio they have today, and that list can only shrink: an entry that
 * starts passing fails the test until it is removed, as `PENDING` does in
 * link-integrity.test.ts. Whether to change them is a design question for
 * Orbs, so the PR raises it rather than picking new colours.
 */

const meta = {
  title: 'Foundations/RebuildTokens',
  parameters: { layout: 'fullscreen' },
} satisfies Meta

export default meta
type Story = StoryObj<typeof meta>

type Theme = 'light' | 'dark'

/** Appendix E plus the eyebrow, step and button values from design-system.md and the reference CSS. */
const EXPECTED: Record<string, Record<Theme, string>> = {
  bg: { light: '#f6f6f6', dark: '#111114' },
  surface: { light: '#fbfbf9', dark: '#18181d' },
  fg: { light: '#1d1f24', dark: '#ececf1' },
  'fg-2': { light: '#4a4f5a', dark: '#c8c8d2' },
  muted: { light: '#5f6470', dark: '#a2a2ad' },
  line: { light: '#e7e7ea', dark: '#2a2a31' },
  'line-2': { light: '#d4d5da', dark: '#3a3a44' },
  accent: { light: '#3346f2', dark: '#8e9bff' },
  'accent-2': { light: '#5c6ff4', dark: '#a9b3ff' },
  'accent-soft': { light: '#ebedfc', dark: '#1e2244' },
  peri: { light: '#7a89e9', dark: '#9aa6f0' },
  pink: { light: '#dc8ae0', dark: '#e39ae6' },
  'pink-ink': { light: '#a153a6', dark: '#e3a2e7' },
  'pink-soft': { light: '#f8edf9', dark: '#2a1b2d' },
  sky: { light: '#80c6eb', dark: '#80c6eb' },
  cyan: { light: '#23beca', dark: '#23beca' },
  ink: { light: '#121214', dark: '#09090b' },
  ok: { light: '#1f9d6b', dark: '#4fd39b' },
  warn: { light: '#c2410c', dark: '#ff9466' },
  eyebrow: { light: '#33333a', dark: '#ffffff' },
  'step-off': { light: '#6b6f7a', dark: '#8a8a96' },
  btn: { light: '#5161dc', dark: '#5161dc' },
  'btn-hover': { light: '#3346f2', dark: '#6f7ff0' },
}

/** Text tokens, each held to the page and to a card. */
const TEXT = ['fg', 'fg-2', 'muted', 'accent', 'pink-ink', 'eyebrow', 'step-off', 'ok', 'warn']
const GROUNDS = ['bg', 'surface']

/** Button labels, on the fill behind them. */
const ON_FILL = [
  ['on-btn', 'btn'],
  ['on-btn', 'btn-hover'],
] as const

/**
 * Below AA in the reference, ratio as of the hand-off. Shrink-only.
 *  - The dark primary button's hover fill, under its 12px white label.
 *  - Green status text in light mode: the network pill and the burn ledger's
 *    "ok" state (inner.css .ip-pill.ok, rv-c.css .st.ok).
 */
const KNOWN: Record<string, number> = {
  'dark on-btn on btn-hover': 3.52,
  'light ok on bg': 3.19,
  'light ok on surface': 3.33,
}

function hexToRgb(hex: string): string {
  const n = parseInt(hex.slice(1), 16)
  return `rgb(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255})`
}

function parse(colour: string): number[] {
  const parts = colour.match(/\d+(\.\d+)?/g)
  if (!parts) throw new Error(`cannot parse colour: ${colour}`)
  return parts.slice(0, 3).map(Number)
}

/** Relative luminance, per WCAG 2.1. */
function luminance([r, g, b]: number[]): number {
  const channel = (value: number) => {
    const v = value / 255
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
  }
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b)
}

function ratio(a: string, b: string): number {
  const [x, y] = [luminance(parse(a)), luminance(parse(b))]
  const [light, dark] = x > y ? [x, y] : [y, x]
  return (light + 0.05) / (dark + 0.05)
}

/** Resolves `--rb-<name>` on a live element, so the theme's cascade applies. */
function token(el: HTMLElement, name: string): string {
  const probe = document.createElement('span')
  probe.style.color = `var(--rb-${name})`
  el.appendChild(probe)
  const value = getComputedStyle(probe).color
  probe.remove()
  return value
}

/** Runs `fn` in each theme and restores whichever the story started in. */
function inThemes(fn: (theme: Theme) => void) {
  const html = document.documentElement
  const wasDark = html.classList.contains('dark')
  try {
    for (const theme of ['light', 'dark'] as const) {
      html.classList.toggle('dark', theme === 'dark')
      fn(theme)
    }
  } finally {
    html.classList.toggle('dark', wasDark)
  }
}

const probe = (canvas: HTMLElement, id: string) => canvas.querySelector(`[data-testid="${id}"]`) as HTMLElement

export const Values: Story = {
  render: () => (
    <div>
      <div data-testid="home" />
      <div data-testid="inner" className="rb-inner" />
    </div>
  ),
  play: async ({ canvasElement }) => {
    const home = probe(canvasElement, 'home')
    const inner = probe(canvasElement, 'inner')
    const wrong: string[] = []
    inThemes((theme) => {
      for (const [name, values] of Object.entries(EXPECTED)) {
        const got = token(home, name)
        if (got !== hexToRgb(values[theme])) wrong.push(`${theme} ${name}: ${got}, expected ${values[theme]}`)
      }
      // Inner pages darken their bands with a bluer ink in light mode only.
      const innerInk = theme === 'light' ? '#1c1e24' : '#09090b'
      if (token(inner, 'ink') !== hexToRgb(innerInk)) wrong.push(`${theme} inner ink: ${token(inner, 'ink')}`)
    })
    expect(wrong).toEqual([])
  },
}

export const Contrast: Story = {
  render: () => <div data-testid="root" />,
  play: async ({ canvasElement }) => {
    const root = probe(canvasElement, 'root')
    const failing: Record<string, number> = {}
    inThemes((theme) => {
      const pairs = [...TEXT.flatMap((fg) => GROUNDS.map((bg) => [fg, bg] as const)), ...ON_FILL]
      for (const [fg, bg] of pairs) {
        const value = ratio(token(root, fg), token(root, bg))
        if (value < 4.5) failing[`${theme} ${fg} on ${bg}`] = Math.round(value * 100) / 100
      }
    })
    expect(failing).toEqual(KNOWN)
  },
}

/**
 * The Tailwind mapping resolves to the tokens, not to literals or nothing.
 * Font families are not checked here: the preview forces Montserrat on every
 * element with `!important` (.storybook/preview-head.html).
 */
export const TailwindClasses: Story = {
  render: () => (
    <div
      data-testid="el"
      className="max-w-rb-container border border-rb-line bg-rb-surface py-rb-section text-rb-h2 text-rb-fg-2"
    >
      Orbs
    </div>
  ),
  play: async ({ canvasElement }) => {
    const el = probe(canvasElement, 'el')
    const style = getComputedStyle(el)
    inThemes((theme) => {
      expect(getComputedStyle(el).backgroundColor).toBe(hexToRgb(EXPECTED.surface[theme]))
      expect(getComputedStyle(el).color).toBe(hexToRgb(EXPECTED['fg-2'][theme]))
      expect(getComputedStyle(el).borderTopColor).toBe(hexToRgb(EXPECTED.line[theme]))
    })
    expect(style.maxWidth).toBe('1240px')
    expect(style.letterSpacing).not.toBe('normal')
    expect(parseFloat(style.paddingTop)).toBeGreaterThanOrEqual(64)
  },
}
