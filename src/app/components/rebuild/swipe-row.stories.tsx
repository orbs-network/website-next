import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { expect, fireEvent, userEvent, waitFor } from 'storybook/test'
import { SwipeRow } from './swipe-row'

/**
 * The shared carousel (carousel.css), at a phone's width where the row is a
 * swipe strip. The native scrollbar is gone (design QA, 16 Dec 2026), so these
 * check that the row still scrolls, that a keyboard can still reach it, and
 * that the cue still reports where the reader is.
 */
const meta = {
  title: 'Rebuild/SwipeRow',
  parameters: {
    viewport: { options: { phone390: { name: 'Phone 390', styles: { width: '390px', height: '844px' } } } },
  },
  globals: { viewport: { value: 'phone390' } },
  decorators: [
    (Story) => (
      <div className="rb" style={{ padding: '0 24px' }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta

export default meta
type Story = StoryObj<typeof meta>

const card = { padding: 16, border: '1px solid var(--rb-line)', height: 120 }

/** Cards with nothing focusable inside: the row itself joins the Tab order. */
export const PlainCards: Story = {
  render: () => (
    <>
      <SwipeRow className="grid g4" swipeLabel="Swipe">
        {[1, 2, 3, 4].map((n) => (
          <div key={n} style={card}>
            Card {n}
          </div>
        ))}
      </SwipeRow>
      <button type="button">After</button>
    </>
  ),
  play: async ({ canvasElement }) => {
    const row = canvasElement.querySelector('.rb-carousel-row') as HTMLElement
    const cue = canvasElement.querySelector('.rb-swipe-cue') as HTMLElement
    await waitFor(() => expect(cue).toHaveClass('on'))

    // No scrollbar, and no space kept for one, but the row still overflows and scrolls.
    await expect(getComputedStyle(row).scrollbarWidth).toBe('none')
    await expect(row.offsetHeight - row.clientHeight).toBe(0)
    await expect(row.scrollWidth).toBeGreaterThan(row.clientWidth)
    await expect(cue.querySelector('.n')).toHaveTextContent('1 / 4')

    // Reachable by Tab, with the 2px ring every control shows.
    await expect(row.tabIndex).toBe(0)
    await userEvent.tab()
    await expect(row).toHaveFocus()
    const ring = getComputedStyle(row)
    await expect(ring.outlineStyle).toBe('solid')
    await expect(ring.outlineWidth).toBe('2px')

    // The arrow nudges until the first swipe, then stays still; the count follows the scroll.
    const arrow = cue.querySelector('.arrow') as HTMLElement
    await expect(getComputedStyle(arrow).animationName).not.toBe('none')
    row.scrollLeft = row.scrollWidth
    fireEvent.scroll(row)
    await waitFor(() => expect(cue).toHaveClass('moved'))
    await expect(getComputedStyle(arrow).animationName).toBe('none')
    await expect(cue.querySelector('.n')).toHaveTextContent('4 / 4')
  },
}

/** Cards that are links: Tab already reaches every card, so the row stays out of the Tab order. */
export const LinkCards: Story = {
  render: () => (
    <SwipeRow className="grid g4" swipeLabel="Swipe">
      {[1, 2, 3, 4].map((n) => (
        <a key={n} href={`#card-${n}`} style={{ ...card, display: 'block' }}>
          Card {n}
        </a>
      ))}
    </SwipeRow>
  ),
  play: async ({ canvasElement }) => {
    const row = canvasElement.querySelector('.rb-carousel-row') as HTMLElement
    await waitFor(() => expect(canvasElement.querySelector('.rb-swipe-cue')).toHaveClass('on'))
    await expect(row).not.toHaveAttribute('tabindex')
  },
}
