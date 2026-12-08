import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { expect, userEvent, waitFor } from 'storybook/test'
import { BACK_TO_TOP_MIN_VIEWPORTS, BackToTop } from './back-to-top'

const link = (root: HTMLElement) => root.querySelector<HTMLAnchorElement>('.rb-to-top a')!
const wrap = (root: HTMLElement) => root.querySelector<HTMLElement>('.rb-to-top')!

/** A page `viewports` screens tall, with a home link standing in for the header's. */
function page(viewports: number) {
  return function Page() {
    return (
      <>
        <a href="#home" data-home-link="">
          Orbs home
        </a>
        <div style={{ height: `${viewports * 100}vh` }} />
        <BackToTop label="Back to top" lang="en" />
      </>
    )
  }
}

const meta = {
  title: 'Rebuild/BackToTop',
  component: BackToTop,
  args: { label: 'Back to top', lang: 'en' },
} satisfies Meta<typeof BackToTop>

export default meta
type Story = StoryObj<typeof meta>

/** SPEC RB-04, from the reference's r16a.js: a long page offers the link. */
export const ShownOnALongPage: Story = {
  render: page(BACK_TO_TOP_MIN_VIEWPORTS + 1),
  play: async ({ canvasElement }) => {
    await waitFor(() => expect(wrap(canvasElement)).not.toHaveAttribute('hidden'))
    await expect(link(canvasElement)).toHaveTextContent('Back to top')
    await expect(link(canvasElement)).toHaveAttribute('href', '#main')
    await expect(getComputedStyle(wrap(canvasElement)).display).toBe('flex')
  },
}

/** A short page does not: it would only repeat the browser's own Home key. */
export const HiddenOnAShortPage: Story = {
  render: page(1),
  play: async ({ canvasElement }) => {
    await new Promise((r) => setTimeout(r, 100))
    await expect(wrap(canvasElement)).toHaveAttribute('hidden')
    await expect(getComputedStyle(wrap(canvasElement)).display).toBe('none')
  },
}

/** Clicking returns to the top and puts focus on the home link, where the reader now is. */
export const ReturnsToTheTopAndFocusesHome: Story = {
  render: page(BACK_TO_TOP_MIN_VIEWPORTS + 1),
  play: async ({ canvasElement }) => {
    await waitFor(() => expect(wrap(canvasElement)).not.toHaveAttribute('hidden'))
    link(canvasElement).scrollIntoView()
    await waitFor(() => expect(window.scrollY).toBeGreaterThan(0))
    await userEvent.click(link(canvasElement))
    await waitFor(() => expect(window.scrollY).toBe(0), { timeout: 3000 })
    await expect(document.activeElement).toBe(canvasElement.querySelector('[data-home-link]'))
    // The hash link is the no-script path only; with script the address does not change.
    await expect(window.location.hash).not.toBe('#main')
  },
}
