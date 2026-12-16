import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { expect, waitFor } from 'storybook/test'
import en from '@/i18n/messages/rebuild/en.json'
import { ProductCard } from '../dspot/product-cards'
import { SwipeRow } from '../swipe-row'
import { FLOW_TICK_MS, FlowBar, FlowCount, FlowStatus, FlowTicker } from './flow-ticker'
import { HubPause } from './hub-pause'
import { HubArt } from './institutional-illustrations'
import { FLOW_FILLED, FLOW_SLICES } from './institutional-model'
import './institutional.css'

/**
 * The Institutional page's client parts, in the page's own markup and CSS:
 * the hero mesh, whose animation stops while it cannot be seen, the execution
 * flow filling its order, and the product cards' swipe row at a phone's width.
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
    <SwipeRow kind="r16b" className="grid g4 pc-row" swipeLabel={en.common.script.swipe}>
      {(['twap', 'limit', 'sltp', 'swap'] as const).map((id) => (
        <ProductCard
          key={id}
          href={`#${id}`}
          art={null}
          kicker={{ children: id }}
          name={{ children: id }}
          body={{ children: en.institutional.products[id].body }}
          link={{ children: id }}
        />
      ))}
    </SwipeRow>
  ),
  play: async ({ canvasElement }) => {
    const cue = canvasElement.querySelector('.r16b-cue') as HTMLElement
    await waitFor(() => expect(cue).toHaveClass('on'))
    await expect(cue.querySelector('.n')).toHaveTextContent('1 / 4')
  },
}

const script = en.common.script
const flowCount = (root: HTMLElement) => root.querySelector('.prog .pl b') as HTMLElement
const flowStatus = (root: HTMLElement) => root.querySelector('.xs .s') as HTMLElement
const flowBar = (root: HTMLElement) => root.querySelector('.pt i') as HTMLElement

/** The flow's moving parts in the page's markup, starting from slice `start`. */
function flow(start: number) {
  return function Flow() {
    return (
      <div className="r7-flow">
        <FlowTicker start={start} total={FLOW_SLICES} label={en.institutional.flow.label}>
          <ol className="xs">
            <li className="now">
              <span className="n">3</span>
              <div>
                <span className="k">{en.institutional.flow.executed.kicker}</span>
                <div className="xt">
                  <h4>{en.institutional.flow.executed.title}</h4>
                  <FlowStatus
                    initial={{ children: en.institutional.flow.executing }}
                    executing={{ text: script.executing }}
                    complete={{ text: script.complete }}
                  />
                </div>
                <p>{en.institutional.flow.executed.body}</p>
              </div>
            </li>
          </ol>
          <div className="prog">
            <div className="pl">
              <span>{en.institutional.flow.slices}</span>
              <FlowCount initial={{ children: en.institutional.flow.count }} template={{ text: script.sliceCount }} />
            </div>
            <div className="pt">
              <FlowBar />
            </div>
          </div>
        </FlowTicker>
      </div>
    )
  }
}

/** On screen, the flow fills one more slice every tick (reference `rv-c.js`). */
export const FlowFillsSliceBySlice: Story = {
  render: flow(FLOW_FILLED),
  play: async ({ canvasElement }) => {
    await expect(flowCount(canvasElement)).toHaveTextContent(en.institutional.flow.count)
    await expect(flowBar(canvasElement).style.width).toBe('20.8%')
    await waitFor(() => expect(flowCount(canvasElement)).toHaveTextContent('6 of 24'), {
      timeout: FLOW_TICK_MS * 2,
    })
    await expect(flowBar(canvasElement).style.width).toBe('25%')
    await expect(flowStatus(canvasElement)).toHaveTextContent('Executing')
  },
}

/**
 * A step's status sits on its title's line, just after the title, not at the card's far
 * edge (design QA, 16 Dec); the step is two columns, number and text, at every width.
 */
export const FlowStatusBesideItsStep: Story = {
  render: flow(FLOW_FILLED),
  play: async ({ canvasElement }) => {
    const title = (canvasElement.querySelector('.xs h4') as HTMLElement).getBoundingClientRect()
    const status = flowStatus(canvasElement).getBoundingClientRect()
    await expect(status.left - title.right).toBeGreaterThanOrEqual(0)
    await expect(status.left - title.right).toBeLessThanOrEqual(16)
    await expect(status.top).toBeLessThan(title.bottom)
    const li = canvasElement.querySelector('.xs > li') as HTMLElement
    await expect(getComputedStyle(li).gridTemplateColumns.split(' ')).toHaveLength(2)
  },
}

/** At the last slice the step reads "Complete"; the next tick starts the order over. */
export const FlowCompletesAndStartsOver: Story = {
  render: flow(FLOW_SLICES - 1),
  play: async ({ canvasElement }) => {
    await waitFor(() => expect(flowCount(canvasElement)).toHaveTextContent('24 of 24'), {
      timeout: FLOW_TICK_MS * 2,
    })
    await expect(flowStatus(canvasElement)).toHaveTextContent('Complete')
    await expect(flowBar(canvasElement).style.width).toBe('100%')
    await waitFor(() => expect(flowCount(canvasElement)).toHaveTextContent('1 of 24'), {
      timeout: FLOW_TICK_MS * 2,
    })
    await expect(flowStatus(canvasElement)).toHaveTextContent('Executing')
    await expect(flowBar(canvasElement).style.width).toBe('4.2%')
  },
}

/** A hidden tab holds the flow where it is; coming back lets it carry on. */
export const FlowHoldsInHiddenTab: Story = {
  render: flow(FLOW_FILLED),
  beforeEach: () => () => {
    delete (document as { hidden?: boolean }).hidden
  },
  play: async ({ canvasElement }) => {
    setTabHidden(true)
    await new Promise((r) => setTimeout(r, FLOW_TICK_MS * 2 + 200))
    await expect(flowCount(canvasElement)).toHaveTextContent(en.institutional.flow.count)
    setTabHidden(false)
    await waitFor(() => expect(flowCount(canvasElement)).toHaveTextContent('6 of 24'), {
      timeout: FLOW_TICK_MS * 2,
    })
  },
}
