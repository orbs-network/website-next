import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { expect, fn, waitFor } from 'storybook/test'
import en from '@/i18n/messages/rebuild/en.json'
import { forgetNetworkStats, LiveStat } from '../live-stat'
import './security.css'

/**
 * The Security and audits page's one client island, the live staking figures
 * (`LiveStat`), in the Network security facts row with the page's own CSS:
 * the live values replace the fallbacks without moving the row.
 */
const meta = {
  title: 'Rebuild/Security and audits/Network facts',
  decorators: [
    (Story) => (
      <div className="rb rb-sec">
        <section className="rvb-sec">
          <div className="rb-wrap" style={{ maxWidth: 560 }}>
            <div className="rvb-side">
              <Story />
            </div>
          </div>
        </section>
      </div>
    ),
  ],
} satisfies Meta

export default meta
type Story = StoryObj<typeof meta>

const copy = en['security-and-audits'].network
const STATS = { stakeBackingElected: 1_189_559_522.474, electedGuardians: 21, asOf: '2026-12-07T10:00:00.000Z' }

/** Holds the route's answer until the play has measured the row with the fallbacks in it. */
let answer: () => void = () => {}
const fetchStats = fn(
  () =>
    new Promise<Response>((resolve) => {
      answer = () => resolve(Response.json(STATS))
    })
)

function Facts() {
  return (
    <div className="rvb-facts" data-testid="facts">
      <div>
        <span className="fig">
          <LiveStat kind="total" locale="en">
            1.1B
          </LiveStat>
        </span>
        <span className="lbl">{copy.staked}</span>
      </div>
      <div>
        <span className="fig">
          <LiveStat kind="committee" locale="en">
            22
          </LiveStat>
        </span>
        <span className="lbl">{copy.guardians}</span>
      </div>
    </div>
  )
}

export const LiveFigures: Story = {
  render: () => <Facts />,
  beforeEach: () => {
    const real = window.fetch
    window.fetch = fetchStats as typeof window.fetch
    fetchStats.mockClear()
    forgetNetworkStats()
    return () => {
      window.fetch = real
      forgetNetworkStats()
    }
  },
  play: async ({ canvasElement }) => {
    const figures = () => [...canvasElement.querySelectorAll<HTMLElement>('[data-staking]')]
    const facts = canvasElement.querySelector<HTMLElement>('[data-testid="facts"]')!
    await waitFor(() => expect(fetchStats).toHaveBeenCalledTimes(1))
    expect(figures().map((el) => el.textContent)).toEqual(['1.1B', '22'])
    const before = facts.offsetHeight
    expect(before).toBeGreaterThan(0)
    answer()
    await waitFor(() => expect(figures().every((el) => el.dataset.stakingLive === 'true')).toBe(true))
    expect(figures().map((el) => el.textContent)).toEqual(['1.2B', '21'])
    expect(facts.offsetHeight).toBe(before)
    // Figure above label, one pair per column, as in the reference.
    const [fig, lbl] = [...facts.firstElementChild!.children] as HTMLElement[]
    expect(getComputedStyle(fig).display).toBe('block')
    expect(lbl.getBoundingClientRect().top).toBeGreaterThan(fig.getBoundingClientRect().top)
  },
}
