import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { expect, waitFor } from 'storybook/test'
import en from '@/i18n/messages/rebuild/en.json'
import { HeroScreen } from './hero-screen'
import { preferReducedMotion, sleep } from './home-story-utils'
import './home.css'

/** The English catalog, read directly: the screen only needs words, not ICU. */
const s = (key: string) => {
  const value = key.split('.').reduce<unknown>((o, k) => (o as Record<string, unknown>)[k], en.home)
  return { children: String(value) }
}

const meta = {
  title: 'Rebuild/Home/HeroScreen',
  component: HeroScreen,
  args: {
    s,
    label: en.home.hero.screen.label,
    orderToast: en.common.script.orderToast,
  },
  decorators: [
    (Story) => (
      <div className="rb rb-home">
        <section className="hero">
          <div className="hero-grid" style={{ maxWidth: 720, padding: 24 }}>
            <Story />
          </div>
        </section>
      </div>
    ),
  ],
} satisfies Meta<typeof HeroScreen>

export default meta
type Story = StoryObj<typeof meta>

const q = (root: HTMLElement, sel: string) => root.querySelector<HTMLElement>(sel)!

/**
 * The engine takes over from the still frame: it opens on one position with
 * the new row about to appear, and the price starts ticking within a second.
 */
export const PlaysOnScreen: Story = {
  play: async ({ canvasElement }) => {
    const before = q(canvasElement, '[data-mark]').textContent
    await waitFor(() => expect(q(canvasElement, '[data-pc]')).toHaveTextContent('1'))
    await expect(q(canvasElement, '[data-row]')).not.toHaveClass('on')
    await waitFor(() => expect(q(canvasElement, '[data-mark]').textContent).not.toBe(before), { timeout: 3000 })
    // The chart is redrawn from the same numbers: still candles, still a last-price line.
    await expect(canvasElement.querySelectorAll('.hx-svg rect.v').length).toBeGreaterThanOrEqual(30)
    await expect(canvasElement.querySelector('.hx-svg .lp')).not.toBeNull()
  },
}

/** The order fills with the catalog's toast, the size filled into its placeholder. */
export const FillsTheSampleOrder: Story = {
  play: async ({ canvasElement }) => {
    await waitFor(() => expect(q(canvasElement, '.hx-note')).toHaveClass('on'), { timeout: 5000 })
    await expect(q(canvasElement, '[data-tmsg]').textContent).toMatch(/^Long 20x, 0\.\d{3} BTC$/)
    await waitFor(() => expect(q(canvasElement, '[data-pc]')).toHaveTextContent('2'), { timeout: 2000 })
    await expect(q(canvasElement, '[data-row]')).toHaveClass('on')
  },
}

/** Reduced motion: the first brand and the still frame stay exactly as rendered. */
export const StillUnderReducedMotion: Story = {
  beforeEach: preferReducedMotion,
  play: async ({ canvasElement }) => {
    const mark = q(canvasElement, '[data-mark]').textContent
    await sleep(1500)
    await expect(q(canvasElement, '.hxa')).toHaveAttribute('data-b', '0')
    await expect(q(canvasElement, '[data-mark]').textContent).toBe(mark)
    await expect(q(canvasElement, '[data-pc]')).toHaveTextContent('2')
    await expect(q(canvasElement, '[data-row]')).toHaveClass('on')
  },
}

/** The screen is one image to assistive tech: a label, and nothing inside it read out. */
export const OneLabelledImage: Story = {
  beforeEach: preferReducedMotion,
  play: async ({ canvasElement }) => {
    const hx = q(canvasElement, '.hx')
    await expect(hx).toHaveAttribute('role', 'img')
    await expect(hx).toHaveAccessibleName(en.home.hero.screen.label)
    for (const child of hx.children) await expect(child).toHaveAttribute('aria-hidden', 'true')
  },
}
