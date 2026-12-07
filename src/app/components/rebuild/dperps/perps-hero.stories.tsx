import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { expect, waitFor } from 'storybook/test'
import en from '@/i18n/messages/rebuild/en.json'
import { preferReducedMotion, sleep } from '../home/home-story-utils'
import { PerpsHero } from './perps-hero'
import type { PerpsHeroText } from './perps-hero-engine'
import { PerpsHeroScreen } from './perps-hero-screen'
import './dperps.css'

/** The English catalog, read directly: the screen only needs words, not ICU. */
const word = (catalog: object, key: string) =>
  String(key.split('.').reduce<unknown>((o, k) => (o as Record<string, unknown>)[k], catalog))
const s = (key: string) => ({ children: word(en.dperps, key) })
const t = (key: string) => ({ text: word(en.dperps, key) })
const c = (key: string) => ({ text: word(en.common, key) })

const TEXT: PerpsHeroText = {
  market: t('screen.order.market'),
  buyLong: t('screen.order.buyLong'),
  sellShort: t('screen.order.sellShort'),
  long: c('script.long'),
  short: c('script.short'),
  notAvailable: c('script.notAvailable'),
  orderFilled: c('script.orderFilled'),
  orderFilledDetail: c('script.orderFilledDetail'),
  positionClosed: c('script.positionClosed'),
  positionClosedDetail: c('script.positionClosedDetail'),
}

const meta = {
  title: 'Rebuild/dPERPS/PerpsHero',
  component: PerpsHero,
  args: {
    label: en.dperps.screen.label,
    text: TEXT,
    children: (
      <PerpsHeroScreen
        s={s}
        volume={{
          children: (
            <>
              Volume{' '}
              <i className="u" data-vl="">
                1.24 K
              </i>
            </>
          ),
        }}
        poweredBy={{ children: 'Powered by Orbs' }}
        docs={{ children: en.common.nav.docs }}
        privacy={{ children: en.common.footer.privacyPolicy }}
      />
    ),
  },
  decorators: [
    (Story, { parameters }) => (
      <div className="rb rb-dperps">
        <section className="hero band-dark pph">
          <div className="rb-wrap pph-stage" style={{ maxWidth: parameters.stageWidth ?? 1200 }}>
            <Story />
          </div>
        </section>
      </div>
    ),
  ],
} satisfies Meta<typeof PerpsHero>

export default meta
type Story = StoryObj<typeof meta>

const q = (root: HTMLElement, sel: string) => root.querySelector<HTMLElement>(sel)!

/**
 * The engine takes over from the still frame: the price ticks within a second,
 * the chart is redrawn from the same candles, and the clock starts.
 */
export const PlaysOnScreen: Story = {
  play: async ({ canvasElement }) => {
    const before = q(canvasElement, '[data-mark]').textContent
    await waitFor(() => expect(q(canvasElement, '[data-mark]').textContent).not.toBe(before), { timeout: 3000 })
    await expect(canvasElement.querySelectorAll('.ppx-svg rect.v').length).toBeGreaterThanOrEqual(30)
    await expect(canvasElement.querySelector('.ppx-svg .lp')).not.toBeNull()
  },
}

/**
 * The scripted order fills at 2.8s with the catalog's toast, its placeholders
 * filled, and joins the positions; at 6.4s the next brand and side come up.
 */
export const FillsTheScriptedOrder: Story = {
  play: async ({ canvasElement }) => {
    await expect(q(canvasElement, '[data-pc]')).toHaveTextContent('2')
    await waitFor(() => expect(canvasElement.querySelector('.ppx-toast.ac')).not.toBeNull(), { timeout: 5000 })
    const toast = q(canvasElement, '.ppx-toast.ac')
    await expect(toast.querySelector('b')).toHaveTextContent('Order filled')
    await expect(toast.querySelector('span')?.textContent).toMatch(/^Long BTC 20x, \d+\.\d{3} BTC at [\d,]+\.\d$/)
    await expect(q(canvasElement, '[data-pc]')).toHaveTextContent('3')
    await expect(canvasElement.querySelectorAll('[data-rows] .pr')).toHaveLength(3)

    await waitFor(() => expect(q(canvasElement, '.ppx')).toHaveAttribute('data-b', '1'), { timeout: 5000 })
    await expect(q(canvasElement, '[data-buy]')).toHaveTextContent(en.dperps.screen.order.sellShort)
  },
}

/** Reduced motion: the still frame stays exactly as rendered, but the screen is still fitted. */
export const StillUnderReducedMotion: Story = {
  beforeEach: preferReducedMotion,
  play: async ({ canvasElement }) => {
    const mark = q(canvasElement, '[data-mark]').textContent
    await sleep(1500)
    await expect(q(canvasElement, '.ppx')).toHaveAttribute('data-b', '0')
    await expect(q(canvasElement, '.ppx')).toHaveAttribute('data-m', 'w')
    await expect(q(canvasElement, '[data-mark]').textContent).toBe(mark)
    await expect(q(canvasElement, '[data-pc]')).toHaveTextContent('2')
    await expect(canvasElement.querySelector('.ppx-toast')).toBeNull()
  },
}

/** A narrow box gets the compact layout, scaled down from 640px. */
export const CompactWhenNarrow: Story = {
  parameters: { stageWidth: 360 },
  beforeEach: preferReducedMotion,
  play: async ({ canvasElement }) => {
    const root = q(canvasElement, '.ppx')
    await waitFor(() => expect(root).toHaveAttribute('data-m', 'c'))
    const z = Number(q(canvasElement, '.ppx-fit').style.getPropertyValue('--z'))
    await expect(z).toBeCloseTo(root.clientWidth / 640, 3)
    await expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(window.innerWidth)
  },
}

/** The screen is one image to assistive tech: a label, and nothing inside it read out. */
export const OneLabelledImage: Story = {
  beforeEach: preferReducedMotion,
  play: async ({ canvasElement }) => {
    const root = q(canvasElement, '.ppx')
    await expect(root).toHaveAttribute('role', 'img')
    await expect(root).toHaveAccessibleName(en.dperps.screen.label)
    for (const child of root.children) await expect(child).toHaveAttribute('aria-hidden', 'true')
  },
}
