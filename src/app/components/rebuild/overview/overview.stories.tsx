import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { expect, waitFor } from 'storybook/test'
import { GuardianDots } from './guardian-dots'
import { GUARD_DOTS, GUARD_LIT, GUARD_STEP, GUARD_TICK_MS } from './overview-model'
import './overview.css'

/**
 * The Network overview page's client part, in the page's own markup and CSS:
 * the Guardians strip in the network map, one dot lighting or going out
 * every tick.
 */
const meta = {
  title: 'Rebuild/Overview/Islands',
  decorators: [
    (Story) => (
      <main>
        <div className="rb rb-overview">
          <section className="hero">
            <div className="rb-wrap">
              <div className="rvc-map">
                <div className="tier t-l3">
                  <div className="core">
                    <div className="guard">
                      <Story />
                    </div>
                  </div>
                </div>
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

/** Which dots are lit, as a string of 1s and 0s. */
const pattern = (root: HTMLElement) =>
  [...root.querySelectorAll('.gd i')].map((i) => (i.classList.contains('on') ? '1' : '0')).join('')

const initial = Array.from({ length: GUARD_DOTS }, (_, i) => (GUARD_LIT(i) ? '1' : '0')).join('')

/** Makes `document.hidden` report `hidden` and tells the page, as a tab switch does. */
function setTabHidden(hidden: boolean) {
  Object.defineProperty(document, 'hidden', { configurable: true, get: () => hidden })
  document.dispatchEvent(new Event('visibilitychange'))
}

/**
 * Every fourth dot starts lit; the first tick toggles the first dot, the next
 * the eighth, stepping seven round the strip (reference `rv-c.js`).
 */
export const DotsBlink: Story = {
  render: () => <GuardianDots />,
  play: async ({ canvasElement }) => {
    await expect(pattern(canvasElement)).toBe(initial)
    await expect(canvasElement.querySelectorAll('.gd i')).toHaveLength(GUARD_DOTS)
    await waitFor(() => expect(pattern(canvasElement)[0]).toBe('0'), { timeout: GUARD_TICK_MS * 3 })
    await waitFor(() => expect(pattern(canvasElement)[GUARD_STEP]).toBe(GUARD_LIT(GUARD_STEP) ? '0' : '1'), {
      timeout: GUARD_TICK_MS * 3,
    })
  },
}

/** A hidden tab holds the strip as it is; coming back lets it carry on. */
export const DotsHoldInHiddenTab: Story = {
  render: () => <GuardianDots />,
  beforeEach: () => () => {
    // Back to the browser's own `document.hidden`.
    delete (document as { hidden?: boolean }).hidden
  },
  play: async ({ canvasElement }) => {
    setTabHidden(true)
    await new Promise((r) => setTimeout(r, GUARD_TICK_MS * 3))
    await expect(pattern(canvasElement)).toBe(initial)
    setTabHidden(false)
    await waitFor(() => expect(pattern(canvasElement)).not.toBe(initial), { timeout: GUARD_TICK_MS * 3 })
  },
}
