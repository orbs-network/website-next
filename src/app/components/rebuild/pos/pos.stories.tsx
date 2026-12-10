import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { expect, fireEvent, waitFor } from 'storybook/test'
import en from '@/i18n/messages/rebuild/en.json'
import { preferReducedMotion, sleep } from '../home/home-story-utils'
import { RING_GUARDIAN_COUNT, RING_LIT, RING_TICK_MS } from './pos-model'
import { RingDrawing } from './ring-drawing'
import { RingPulse } from './ring-pulse'
import './pos.css'

/**
 * The Proof of Stake page's client parts, in the page's own markup and CSS:
 * the committee ring in the hero, its Guardians lighting and going out one
 * every tick, and the Orbs L3 sphere turning at its centre.
 */
const meta = {
  title: 'Rebuild/Pos/Islands',
  decorators: [
    (Story) => (
      <main>
        <div className="rb rb-pos">
          <section className="hero">
            <div className="rb-wrap">
              <div className="ip-win">
                <Story />
              </div>
            </div>
          </section>
        </div>
      </main>
    ),
  ],
} satisfies Meta

export default meta
type Story = StoryObj<typeof meta>

const ring = (
  <RingPulse label={en.pos.committee.label}>
    <RingDrawing />
  </RingPulse>
)

/** Which Guardians are lit, as a string of 1s and 0s. */
const pattern = (root: HTMLElement) =>
  [...root.querySelectorAll('.ip-ring .g')].map((g) => (g.classList.contains('on') ? '1' : '0')).join('')

const initial = Array.from({ length: RING_GUARDIAN_COUNT }, (_, i) => (RING_LIT(i) ? '1' : '0')).join('')
const firstEdge = (root: HTMLElement) => root.querySelector('.r21-geo line.e')?.getAttribute('x1')

/** Makes `document.hidden` report `hidden` and tells the page, as a tab switch does. */
function setTabHidden(hidden: boolean) {
  Object.defineProperty(document, 'hidden', { configurable: true, get: () => hidden })
  document.dispatchEvent(new Event('visibilitychange'))
}

/**
 * Every third Guardian starts lit; the first tick toggles the first, the next
 * the sixth, stepping five round the ring (reference `inner.js`). The sphere
 * turns meanwhile.
 */
export const RingTwinkles: Story = {
  render: () => ring,
  play: async ({ canvasElement }) => {
    const el = canvasElement.querySelector('.ip-ring') as HTMLElement
    await expect(el).toHaveAttribute('role', 'img')
    await expect(el).toHaveAttribute('aria-label', en.pos.committee.label)
    await expect(pattern(canvasElement)).toBe(initial)
    await waitFor(() => expect(pattern(canvasElement)[0]).toBe('0'), { timeout: RING_TICK_MS * 4 })
    await waitFor(() => expect(pattern(canvasElement)[5]).toBe('1'), { timeout: RING_TICK_MS * 4 })
  },
}

/** The L3 sphere: the reference's subdivided icosahedron, turning while on screen. */
export const OrbTurns: Story = {
  render: () => ring,
  play: async ({ canvasElement }) => {
    const orb = canvasElement.querySelector('.r21-geo') as SVGGElement
    await expect(orb).toHaveAttribute('data-r21-geo', '220,208,40,2')
    await expect(orb.querySelectorAll('line.e')).toHaveLength(120)
    await expect(orb.querySelectorAll('circle.v')).toHaveLength(42)
    const first = firstEdge(canvasElement)
    await waitFor(() => expect(firstEdge(canvasElement)).not.toBe(first), { timeout: 2000 })
  },
}

/** Hovering the ring holds it, as the reference does; leaving lets it carry on. */
export const RingHoldsWhileHovered: Story = {
  render: () => ring,
  play: async ({ canvasElement }) => {
    const el = canvasElement.querySelector('.ip-ring') as HTMLElement
    fireEvent.mouseEnter(el)
    const held = pattern(canvasElement)
    await sleep(RING_TICK_MS * 3)
    await expect(pattern(canvasElement)).toBe(held)
    fireEvent.mouseLeave(el)
    await waitFor(() => expect(pattern(canvasElement)).not.toBe(held), { timeout: RING_TICK_MS * 4 })
  },
}

/** A hidden tab holds the ring and the sphere as they are; coming back lets them carry on. */
export const RingHoldsInHiddenTab: Story = {
  render: () => ring,
  beforeEach: () => () => {
    // Back to the browser's own `document.hidden`.
    delete (document as { hidden?: boolean }).hidden
  },
  play: async ({ canvasElement }) => {
    setTabHidden(true)
    // A frame already requested may still land.
    await sleep(50)
    const held = pattern(canvasElement)
    const edge = firstEdge(canvasElement)
    await sleep(RING_TICK_MS * 3)
    await expect(pattern(canvasElement)).toBe(held)
    await expect(firstEdge(canvasElement)).toBe(edge)
    setTabHidden(false)
    await waitFor(() => expect(pattern(canvasElement)).not.toBe(held), { timeout: RING_TICK_MS * 4 })
    await waitFor(() => expect(firstEdge(canvasElement)).not.toBe(edge), { timeout: 2000 })
  },
}

/** Under reduced motion every Guardian is lit, as the reference shows it, and nothing moves. */
export const RingStillUnderReducedMotion: Story = {
  beforeEach: preferReducedMotion,
  render: () => ring,
  play: async ({ canvasElement }) => {
    const all = '1'.repeat(RING_GUARDIAN_COUNT)
    await waitFor(() => expect(pattern(canvasElement)).toBe(all))
    const edge = firstEdge(canvasElement)
    await sleep(RING_TICK_MS * 3)
    await expect(pattern(canvasElement)).toBe(all)
    await expect(firstEdge(canvasElement)).toBe(edge)
  },
}
