import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { expect, userEvent, waitFor, within } from 'storybook/test'
import { preferReducedMotion, sleep } from './home-story-utils'
import { SPOT_CYCLE_MS, SpotWidget, type SpotWidgetCopy } from './spot-widget'
import './home.css'

const c = (node: string) => ({ node })

const COPY: SpotWidgetCopy = {
  label:
    'Animation: the four dSPOT products in one trading widget. Swap finds the best route, a limit order fills at the set price, TWAP splits a big trade into timed chunks, stop loss and take profit close a position at a floor or a target. Example values.',
  tabs: { twap: c('TWAP'), limit: c('Limit'), sltp: c('Stop loss and take profit'), swap: c('Swap') },
  caps: {
    swap: {
      node: (
        <>
          <b>Swap Aggregator.</b> Best price for an instant swap.
        </>
      ),
    },
    limit: {
      node: (
        <>
          <b>Limit orders.</b> Buy or sell at the user&apos;s price.
        </>
      ),
    },
    twap: {
      node: (
        <>
          <b>TWAP.</b> Split a big trade over time.
        </>
      ),
    },
    sltp: {
      node: (
        <>
          <b>Stop loss and take profit.</b> Sell at a floor or a target.
        </>
      ),
    },
  },
  youPay: c('You pay'),
  youReceive: c('You receive'),
  rate: c('Rate'),
  bestRoute: c('Best route found.'),
  formerly: c('Formerly Liquidity Hub'),
  limitSell: c('Sell 1.50 ETH at'),
  limitLevel: c('Limit 3,700.00'),
  limitFilled: c('Filled at your price.'),
  twapSell: c('Sell over 2 hours'),
  twapFilled: c('8 of 8 trades filled.'),
  twapTrades: c('8 trades of 5 ETH'),
  twapInterval: c('One every 15 min'),
  sltpPosition: c('Long position'),
  sltpTakeProfit: c('Take profit 3,900'),
  sltpEntry: c('Entry 3,420'),
  sltpStopLoss: c('Stop loss 3,150'),
  sltpHit: c('Take profit hit.'),
}

const meta = {
  title: 'Rebuild/Home/SpotWidget',
  component: SpotWidget,
  args: { copy: COPY },
  decorators: [
    (Story) => (
      <div className="rb rb-home" style={{ maxWidth: 560, padding: 24 }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof SpotWidget>

export default meta
type Story = StoryObj<typeof meta>

const pressed = (root: HTMLElement) =>
  within(root)
    .getAllByRole('button')
    .filter((b) => b.getAttribute('aria-pressed') === 'true')
    .map((b) => b.textContent)

/** Shown on its own, the widget moves to the next product every 3.8s: TWAP, then Limit. */
export const CyclesThroughTheProducts: Story = {
  play: async ({ canvasElement }) => {
    const widget = canvasElement.querySelector<HTMLElement>('.sw')!
    await expect(widget).toHaveAttribute('data-k', 'twap')
    await expect(pressed(canvasElement)).toEqual(['TWAP'])
    await expect(widget.querySelector('.sw-p.on')).toHaveAttribute('data-k', 'twap')
    await waitFor(() => expect(widget).toHaveAttribute('data-k', 'limit'), { timeout: SPOT_CYCLE_MS + 1500 })
    await expect(pressed(canvasElement)).toEqual(['Limit'])
    await expect(widget.querySelectorAll('.sw-p.on')).toHaveLength(1)
    await expect(widget.querySelector('.sw-p.on')).toHaveAttribute('data-k', 'limit')
    // The illustration is hidden from assistive tech; the group carries its description.
    await expect(widget.querySelector('.sw-panels')).toHaveAttribute('aria-hidden', 'true')
    await expect(within(canvasElement).getByRole('group')).toHaveAccessibleName(COPY.label)
  },
}

/** Choosing a product hands control to the reader: the cycle stops for good. */
export const ChoosingATabStopsTheCycle: Story = {
  play: async ({ canvasElement }) => {
    const widget = canvasElement.querySelector<HTMLElement>('.sw')!
    await userEvent.click(within(canvasElement).getByRole('button', { name: 'Stop loss and take profit' }))
    await expect(widget).toHaveAttribute('data-k', 'sltp')
    await expect(pressed(canvasElement)).toEqual(['Stop loss and take profit'])
    // Leave the widget, so only the "user chose" rule can be holding it.
    await userEvent.unhover(widget)
    ;(document.activeElement as HTMLElement | null)?.blur()
    await sleep(SPOT_CYCLE_MS + 600)
    await expect(widget).toHaveAttribute('data-k', 'sltp')
  },
}

/** Keyboard focus inside the widget holds the cycle while it is there. */
export const FocusHoldsTheCycle: Story = {
  play: async ({ canvasElement }) => {
    const widget = canvasElement.querySelector<HTMLElement>('.sw')!
    within(canvasElement).getByRole('button', { name: 'TWAP' }).focus()
    await sleep(SPOT_CYCLE_MS + 600)
    await expect(widget).toHaveAttribute('data-k', 'twap')
  },
}

/** The pointer leaving does not release a hold that keyboard focus still has. */
export const FocusOutlastsThePointer: Story = {
  play: async ({ canvasElement }) => {
    const widget = canvasElement.querySelector<HTMLElement>('.sw')!
    within(canvasElement).getByRole('button', { name: 'TWAP' }).focus()
    await userEvent.hover(widget)
    await userEvent.unhover(widget)
    await sleep(SPOT_CYCLE_MS + 600)
    await expect(widget).toHaveAttribute('data-k', 'twap')
  },
}

/** Reduced motion: the widget never moves on its own, and the tabs still work. */
export const StillUnderReducedMotion: Story = {
  beforeEach: preferReducedMotion,
  play: async ({ canvasElement }) => {
    const widget = canvasElement.querySelector<HTMLElement>('.sw')!
    await sleep(SPOT_CYCLE_MS + 600)
    await expect(widget).toHaveAttribute('data-k', 'twap')
    await userEvent.click(within(canvasElement).getByRole('button', { name: 'Swap' }))
    await expect(widget).toHaveAttribute('data-k', 'swap')
  },
}
