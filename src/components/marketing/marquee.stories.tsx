import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { expect, within, waitFor } from 'storybook/test'
import { Marquee } from './marquee'

const meta = {
  title: 'Marketing/Marquee',
  component: Marquee,
  parameters: { layout: 'fullscreen' },
} satisfies Meta<typeof Marquee>

export default meta
type Story = StoryObj<typeof meta>

const PHRASES = ['One API.', 'Every on-chain order type.', 'Institutional-grade execution.']

const args = { phrases: PHRASES, locale: 'en' as const }

export const Default: Story = { args }

/**
 * The phrases exist twice so the loop has no seam — and a screen reader must
 * hear them once.
 *
 * The duplicate is the part that is easy to ship wrong: it looks identical and
 * doubles everything in the accessibility tree.
 */
export const TheDuplicateTrackIsHiddenFromAssistiveTech: Story = {
  args,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)

    // Twice in the DOM, which is what makes the loop seamless.
    await expect(canvasElement.querySelectorAll('li')).toHaveLength(PHRASES.length * 2)

    // Once in the ACCESSIBILITY TREE, which is what matters. `getAllByRole`
    // is the query that proves it — it honours `aria-hidden`, where
    // `getByText` walks the DOM and would happily find both copies. (It did:
    // the first version of this assertion failed with "found multiple
    // elements", which is the DOM answering a question about the a11y tree.)
    await expect(canvas.getAllByRole('listitem')).toHaveLength(PHRASES.length)
  },
}

/**
 * Motion stops for readers who prefer reduced motion — the only stop left
 * since the pause control was removed at the client's request (see the note
 * in `marquee.tsx`).
 */
export const MotionStopsWhenReducedMotionIsPreferred: Story = {
  args,
  play: async ({ canvasElement }) => {
    const track = canvasElement.querySelector('.animate-marquee')

    await expect(track).toBeTruthy()
    // On the SAME element as the animation. `animation-play-state` on a
    // wrapper does nothing to the child, which is how a pause button ends up
    // not pausing.
    await expect(track).toHaveClass('motion-reduce:[animation-play-state:paused]')
  },
}

/** The pause control was removed on purpose; this fails if it creeps back. */
export const HasNoPauseControl: Story = {
  args,
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).queryByRole('button')).toBeNull()
  },
}

/** Measure the painted seam, rather than asserting the width utility's name. */
export const LoopsByExactlyOneCopy: Story = {
  args,
  play: async ({ canvasElement }) => {
    await document.fonts.ready
    const track = canvasElement.querySelector('.animate-marquee') as HTMLElement
    const [first, copy] = [...track.querySelectorAll('ul')]
    await waitFor(() => {
      expect(getComputedStyle(track).animationName).toBe('marquee')
      expect(getComputedStyle(track).animationDuration).toBe('22s')
      expect(Math.abs(track.getBoundingClientRect().width - first.getBoundingClientRect().width * 2)).toBeLessThan(1)
      expect(Math.abs(copy.getBoundingClientRect().width - first.getBoundingClientRect().width)).toBeLessThan(1)
    })
    const animation = track.getAnimations()[0]
    animation.pause()
    animation.currentTime = 0
    const start = first.getBoundingClientRect().left
    // Just before restart, the duplicate occupies the first copy's start.
    animation.currentTime = 21999
    expect(Math.abs(copy.getBoundingClientRect().left - start)).toBeLessThan(1)
  },
}

/**
 * On a phone the band does not move: the phrases stack, centred and whole,
 * and the loop's duplicate is gone. The column shows less than one phrase at
 * a time, so a loop there only ever showed one cut off at both edges.
 */
export const PhoneStacksThePhrases: Story = {
  args,
  parameters: {
    viewport: { options: { phone: { name: 'Phone', styles: { width: '390px', height: '844px' } } } },
  },
  globals: { viewport: { value: 'phone' } },
  play: async ({ canvasElement }) => {
    await document.fonts.ready
    const track = canvasElement.querySelector('.animate-marquee') as HTMLElement
    const band = track.parentElement as HTMLElement
    await waitFor(() => expect(getComputedStyle(track).animationName).toBe('none'))
    const [first, copy] = [...track.querySelectorAll('ul')]
    await expect(getComputedStyle(copy.parentElement as HTMLElement).display).toBe('none')
    const items = [...first.querySelectorAll('li')]
    const bandBox = band.getBoundingClientRect()
    for (const item of items) {
      const box = item.getBoundingClientRect()
      await expect(box.left).toBeGreaterThanOrEqual(bandBox.left)
      await expect(box.right).toBeLessThanOrEqual(bandBox.right)
    }
    // Stacked: each phrase below the one before.
    for (let i = 1; i < items.length; i++) {
      await expect(items[i].getBoundingClientRect().top).toBeGreaterThanOrEqual(
        items[i - 1].getBoundingClientRect().bottom
      )
    }
    await expect(within(canvasElement).getAllByRole('listitem')).toHaveLength(PHRASES.length)
  },
}
