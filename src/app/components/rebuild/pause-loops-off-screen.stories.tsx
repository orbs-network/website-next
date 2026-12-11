import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { expect, waitFor } from 'storybook/test'
import { OFF_SCREEN_CLASS, PauseLoopsOffScreen, watchBox } from './pause-loops-off-screen'

/**
 * The page-level pause, in a real browser: a looping animation out of view is
 * paused, one in view is not, a one-shot animation is left alone, and a loop
 * coming back into view rejoins the loops it ran in step with. A loop that
 * carries its element out of view is judged by its container, and a loop that
 * starts late is found when it starts. A block that pauses itself is left to.
 */
const SPIN = { animation: 'pause-story-spin 4s linear infinite', width: 20, height: 20, display: 'block' }

function Harness() {
  return (
    <main id="main">
      <style>
        {'@keyframes pause-story-spin { to { transform: rotate(1turn) } }' +
          '@keyframes pause-story-drop { to { transform: translateY(20000px) } }'}
      </style>
      <section>
        <i data-testid="near" style={SPIN} />
        <div data-testid="wire" style={{ height: 20 }}>
          <i data-testid="drop" style={{ ...SPIN, animationName: 'pause-story-drop' }} />
        </div>
      </section>
      <section style={{ marginTop: 4000 }}>
        <i data-testid="far" style={SPIN} />
        <i data-testid="held" style={{ ...SPIN, animationPlayState: 'paused' }} />
        <i data-testid="late" style={{ width: 20, height: 20, display: 'block' }} />
        <div data-pauses-itself="">
          <i data-testid="own" style={SPIN} />
        </div>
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
    // A block that pauses itself is its own business.
    await expect(get('own').classList.contains(OFF_SCREEN_CLASS)).toBe(false)
    // A one-shot animation is not a loop: nothing pauses it.
    await expect(get('once').classList.contains(OFF_SCREEN_CLASS)).toBe(false)
    const heldAt = time(get('held'))

    // Carried far out of view by its own loop, but its wire is on screen: it keeps going.
    await expect(watchBox(get('drop'), canvasElement.querySelector('main')!)).toBe(get('wire'))
    await expect(animation(get('drop')).playState).toBe('running')

    // Starts after mount, out of view: found when it starts, and paused.
    get('late').style.animation = 'pause-story-spin 4s linear infinite'
    await waitFor(async () => {
      await expect(animation(get('late')).playState).toBe('paused')
    })

    // Held for a while, then back: it rejoins `near`, which never stopped.
    await new Promise((resolve) => setTimeout(resolve, 600))
    await expect(animation(get('drop')).playState).toBe('running')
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
