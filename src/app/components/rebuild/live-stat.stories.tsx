import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { expect, fn, waitFor } from 'storybook/test'
import { forgetNetworkStats, LiveStat } from './live-stat'

/**
 * Live staking figures (SPEC RB-22): the fallback in the markup is replaced
 * by the route's answer, kept on any failure, and a page with several figures
 * asks once.
 */

const meta = {
  title: 'Rebuild/LiveStat',
  component: LiveStat,
} satisfies Meta<typeof LiveStat>

export default meta
type Story = StoryObj<typeof meta>

const STATS = { stakeBackingElected: 1_189_559_522.474, electedGuardians: 21, asOf: '2026-12-07T10:00:00.000Z' }

/** Swaps `window.fetch` for the story and starts each one with nothing cached. */
function stubFetch(respond: () => Promise<Response>) {
  const mock = fn(respond)
  return {
    mock,
    beforeEach: () => {
      const real = window.fetch
      window.fetch = mock as typeof window.fetch
      mock.mockClear()
      forgetNetworkStats()
      return () => {
        window.fetch = real
        forgetNetworkStats()
      }
    },
  }
}

function Figures() {
  return (
    <p>
      <LiveStat kind="total" locale="en">
        1.1B
      </LiveStat>{' '}
      ORBS,{' '}
      <LiveStat kind="committee" locale="en">
        22
      </LiveStat>{' '}
      Guardians,{' '}
      <LiveStat kind="total" locale="ja">
        11億
      </LiveStat>
    </p>
  )
}

const figures = (canvas: HTMLElement) => [...canvas.querySelectorAll<HTMLElement>('[data-staking]')]

const live = stubFetch(async () => Response.json(STATS))

export const SwapsInTheLiveValue: Story = {
  args: { kind: 'total', locale: 'en', children: '1.1B' },
  render: () => <Figures />,
  beforeEach: live.beforeEach,
  play: async ({ canvasElement }) => {
    await waitFor(() => expect(figures(canvasElement).every((el) => el.dataset.stakingLive === 'true')).toBe(true))
    expect(figures(canvasElement).map((el) => el.textContent)).toEqual(['1.2B', '21', '12億'])
    expect(live.mock).toHaveBeenCalledTimes(1)
    expect(live.mock).toHaveBeenCalledWith('/api/network-stats/')
  },
}

const down = stubFetch(async () => new Response(null, { status: 503 }))

export const KeepsTheFallbackOnError: Story = {
  args: { kind: 'total', locale: 'en', children: '1.1B' },
  render: () => <Figures />,
  beforeEach: down.beforeEach,
  play: async ({ canvasElement }) => {
    await waitFor(() => expect(down.mock).toHaveBeenCalledTimes(1))
    // Let the 503 settle, then check nothing moved.
    await new Promise((resolve) => setTimeout(resolve, 50))
    expect(figures(canvasElement).map((el) => el.textContent)).toEqual(['1.1B', '22', '11億'])
    expect(figures(canvasElement).some((el) => el.dataset.stakingLive)).toBe(false)
  },
}

const garbled = stubFetch(async () => Response.json({ stakeBackingElected: 'lots', electedGuardians: 0 }))

export const KeepsTheFallbackOnABadBody: Story = {
  args: { kind: 'total', locale: 'en', children: '1.1B' },
  render: () => <Figures />,
  beforeEach: garbled.beforeEach,
  play: async ({ canvasElement }) => {
    await waitFor(() => expect(garbled.mock).toHaveBeenCalledTimes(1))
    await new Promise((resolve) => setTimeout(resolve, 50))
    expect(figures(canvasElement).map((el) => el.textContent)).toEqual(['1.1B', '22', '11億'])
  },
}
