import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { expect, waitFor } from 'storybook/test'
import { BRAND_CYCLE_MS, BrandCycle } from './brand-cycle'
import { preferReducedMotion, sleep } from './home-story-utils'
import './home.css'

const meta = {
  title: 'Rebuild/Home/BrandCycle',
  component: BrandCycle,
  args: {
    children: (
      <div className="br-body">
        <div className="br-top">
          <span className="br-logo">Y</span>
          <span className="br-name">Your Exchange</span>
        </div>
        <div className="br-sw">
          <span>Brand color</span>
          <i />
          <i />
          <i />
          <i />
        </div>
      </div>
    ),
  },
  decorators: [
    (Story) => (
      <div className="rb rb-home" style={{ maxWidth: 320, padding: 24 }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof BrandCycle>

export default meta
type Story = StoryObj<typeof meta>

/** On screen, the card steps through the four brand colours. */
export const CyclesTheBrandColour: Story = {
  play: async ({ canvasElement }) => {
    const card = canvasElement.querySelector('.wv-brand')!
    await expect(card).toHaveAttribute('data-b', '0')
    await expect(card).toHaveAttribute('aria-hidden', 'true')
    await waitFor(() => expect(card).toHaveAttribute('data-b', '1'), { timeout: BRAND_CYCLE_MS + 1500 })
  },
}

/** Reduced motion: the first brand stays. */
export const StillUnderReducedMotion: Story = {
  beforeEach: preferReducedMotion,
  play: async ({ canvasElement }) => {
    await sleep(BRAND_CYCLE_MS + 500)
    await expect(canvasElement.querySelector('.wv-brand')).toHaveAttribute('data-b', '0')
  },
}
