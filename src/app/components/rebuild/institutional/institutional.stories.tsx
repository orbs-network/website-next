import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { expect, waitFor } from 'storybook/test'
import en from '@/i18n/messages/rebuild/en.json'
import { SwipeRow } from '../swipe-row'
import { HubPause } from './hub-pause'
import { HubArt } from './institutional-illustrations'
import './institutional.css'

/**
 * The Institutional page's client parts, in the page's own markup and CSS:
 * the hero mesh, whose animation stops while it cannot be seen, and the
 * product cards' swipe row at a phone's width.
 */
const meta = {
  title: 'Rebuild/Institutional/Islands',
  decorators: [
    (Story) => (
      <main>
        <div className="rb rb-institutional">
          <section className="hero">
            <div className="rb-wrap">
              <Story />
            </div>
          </section>
        </div>
      </main>
    ),
  ],
} satisfies Meta

export default meta
type Story = StoryObj<typeof meta>

const hub = (root: HTMLElement) => root.querySelector('.r21-ihub') as HTMLElement
const packet = (root: HTMLElement) => root.querySelector('.ih-pk') as SVGElement

/** Makes `document.hidden` report `hidden` and tells the page, as a tab switch does. */
function setTabHidden(hidden: boolean) {
  Object.defineProperty(document, 'hidden', { configurable: true, get: () => hidden })
  document.dispatchEvent(new Event('visibilitychange'))
}

/**
 * The mesh runs while on screen; scrolled out of view it gets `r13-off`, which
 * pauses its animations, and loses it on the way back.
 */
export const HubPausesOffScreen: Story = {
  render: () => (
    <>
      <HubPause>
        <HubArt />
      </HubPause>
      <div data-testid="spacer" style={{ height: '300vh' }} />
    </>
  ),
  play: async ({ canvasElement }) => {
    const el = hub(canvasElement)
    window.scrollTo(0, 0)
    await expect(el).not.toHaveClass('r13-off')
    await expect(getComputedStyle(packet(canvasElement)).animationPlayState).toBe('running')

    window.scrollTo(0, document.documentElement.scrollHeight)
    await waitFor(() => expect(el).toHaveClass('r13-off'))
    await expect(getComputedStyle(packet(canvasElement)).animationPlayState).toBe('paused')

    window.scrollTo(0, 0)
    await waitFor(() => expect(el).not.toHaveClass('r13-off'))
  },
}

/** A hidden tab pauses the mesh even while it is on screen; coming back resumes it. */
export const HubPausesInHiddenTab: Story = {
  render: () => (
    <HubPause>
      <HubArt />
    </HubPause>
  ),
  beforeEach: () => () => {
    // Back to the browser's own `document.hidden`.
    delete (document as { hidden?: boolean }).hidden
  },
  play: async ({ canvasElement }) => {
    const el = hub(canvasElement)
    await waitFor(() => expect(el).not.toHaveClass('r13-off'))
    setTabHidden(true)
    await expect(el).toHaveClass('r13-off')
    setTabHidden(false)
    await expect(el).not.toHaveClass('r13-off')
  },
}

/** The four product cards' cue counts them ("1 / 4") at a phone's width. */
export const ProductsSwipe: Story = {
  parameters: {
    viewport: { options: { phone390: { name: 'Phone 390', styles: { width: '390px', height: '844px' } } } },
  },
  globals: { viewport: { value: 'phone390' } },
  render: () => (
    <SwipeRow kind="r16b" className="grid g4 r13-prod r15-row" swipeLabel={en.common.script.swipe}>
      {(['twap', 'limit', 'sltp', 'swap'] as const).map((id) => (
        <a key={id} className="x-link card" href={`#${id}`}>
          <h3>{id}</h3>
          <p>{en.institutional.products[id].body}</p>
        </a>
      ))}
    </SwipeRow>
  ),
  play: async ({ canvasElement }) => {
    const cue = canvasElement.querySelector('.r16b-cue') as HTMLElement
    await waitFor(() => expect(cue).toHaveClass('on'))
    await expect(cue.querySelector('.n')).toHaveTextContent('1 / 4')
  },
}
