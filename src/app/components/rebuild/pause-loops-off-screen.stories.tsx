import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { expect, waitFor } from 'storybook/test'
import { OFF_SCREEN_CLASS, PauseLoopsOffScreen } from './pause-loops-off-screen'

/**
 * The page-level pause, in a real browser: a looping animation out of view is
 * paused, one in view is not, a one-shot animation is left alone, and a loop
 * coming back into view rejoins the loops it ran in step with.
 */
const SPIN = { animation: 'pause-story-spin 4s linear infinite', width: 20, height: 20, display: 'block' }

function Harness() {
  return (
    <main id="main">
      <style>{'@keyframes pause-story-spin { to { transform: rotate(1turn) } }'}</style>
      <section>
        <i data-testid="near" style={SPIN} />
      </section>
      <section style={{ marginTop: 4000 }}>
        <i data-testid="far" style={SPIN} />
        <i data-testid="held" style={{ ...SPIN, animationPlayState: 'paused' }} />
      </section>
      <section style={{ marginTop: 4000 }}>
        <i data-testid="once" style={{ ...SPIN, animationIterationCount: 1 }} />
      </section>
      <PauseLoopsOffScreen />
    </main>
  )
}

const meta = { title: 'Rebuild/PauseLoopsOffScreen', component: Harness } satisfies Meta<typeof Harness>
export default meta
type Story = StoryObj<typeof meta>

const animation = (el: Element) => el.getAnimations()[0]
const time = (el: Element) => Number(animation(el).currentTime)

export const PausesOnlyLoopsOutOfView: Story = {
  play: async ({ canvasElement }) => {
    const get = (id: string) => canvasElement.querySelector(`[data-testid="${id}"]`) as HTMLElement
    window.scrollTo(0, 0)
    await waitFor(async () => {
      await expect(animation(get('far')).playState).toBe('paused')
    })
    await expect(animation(get('near')).playState).toBe('running')
    // A one-shot animation is not a loop: nothing pauses it.
    await expect(get('once').classList.contains(OFF_SCREEN_CLASS)).toBe(false)
    const heldAt = time(get('held'))

    // Held for a while, then back: it rejoins `near`, which never stopped.
    await new Promise((resolve) => setTimeout(resolve, 600))
    get('far').scrollIntoView()
    await waitFor(async () => {
      await expect(animation(get('far')).playState).toBe('running')
    })
    await expect(Math.abs(time(get('far')) - time(get('near')))).toBeLessThan(100)
    // The page's own hold is the page's: not moved on, and still held.
    await expect(animation(get('held')).playState).toBe('paused')
    await expect(time(get('held'))).toBe(heldAt)
    await waitFor(async () => {
      await expect(animation(get('near')).playState).toBe('paused')
    })
    window.scrollTo(0, 0)
  },
}
