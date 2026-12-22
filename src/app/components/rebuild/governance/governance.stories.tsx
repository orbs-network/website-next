import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { expect, fireEvent, userEvent, waitFor } from 'storybook/test'
import en from '@/i18n/messages/rebuild/en.json'
import { preferReducedMotion, sleep } from '../home/home-story-utils'
import { OIP_DWELL_MS, REEL } from './governance-model'
import { OipReel } from './oip-reel'
import './governance.css'

/**
 * The Governance page's client part, in the page's own markup and CSS: the
 * proposal reel in the hero, OIP-1 to OIP-11 one at a time, with the bars,
 * Prev, Pause and Next under it.
 */
const meta = {
  title: 'Rebuild/Governance/Islands',
  decorators: [
    (Story) => (
      <main>
        <div className="rb rb-governance">
          <section className="hero band-dark dots rvc-gov-hero">
            <div className="rb-wrap hero-grid">
              <div />
              <div>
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

const r = en.governance.reel
const t = (text: string) => ({ text })
const reel = (
  <OipReel
    label={t(r.label)}
    heading={<span>{r.title}</span>}
    items={REEL.map(({ n, status, date }) => (
      <>
        <div className="top">
          <span className="oipn">OIP-{n}</span>
          <span className={`st ${status === 'accepted' ? 'ok' : 'no'}`}>{en.governance.status[status]}</span>
          <span className="dt">{en.governance.date[date as keyof typeof en.governance.date]}</span>
        </div>
        <h3>{n === 3 ? r.title : r[`oip${n}` as 'oip1'].title}</h3>
        <p>{r[`oip${n}` as 'oip1'].body}</p>
      </>
    ))}
    choose={t(r.choose)}
    show={REEL.map(({ n }) => t(r[`show${n}` as 'show1']))}
    previous={{ label: t(r.previousLabel), text: t(r.previous) }}
    next={{ label: t(r.nextLabel), text: t(r.next) }}
    pause={t(r.pause)}
    play={t(en.common.script.play)}
    pausedPrefix={t(en.common.css.pausedPrefix)}
    foot={<span>{r.votingPower}</span>}
  />
)

const box = (root: HTMLElement) => root.querySelector('.rvc-oips') as HTMLElement
/** The number the counter shows, 1 to 11. */
const counter = (root: HTMLElement) => root.querySelector('.ct b')?.textContent
const showing = (root: HTMLElement) => root.querySelector('.reel li.on')?.getAttribute('data-n')
const runBar = (root: HTMLElement) => root.querySelector('.prog i.run') as HTMLElement | null
/** Whether the running bar's fill is moving, as the browser computes it. */
const fillState = (root: HTMLElement) => {
  const bar = runBar(root)
  return bar ? getComputedStyle(bar, '::after').animationPlayState : null
}
const button = (root: HTMLElement, attr: string) => root.querySelector(`[${attr}]`) as HTMLButtonElement

/** Makes `document.hidden` report `hidden` and tells the page, as a tab switch does. */
function setTabHidden(hidden: boolean) {
  Object.defineProperty(document, 'hidden', { configurable: true, get: () => hidden })
  document.dispatchEvent(new Event('visibilitychange'))
}

/**
 * OIP-1 shows first, its bar fills over the dwell, then OIP-2 takes over: the
 * counter, the showing item and the bars all move together. Only the showing
 * proposal is exposed; changes the reader did not ask for are not announced.
 */
export const AdvancesOnItsOwn: Story = {
  render: () => reel,
  play: async ({ canvasElement }) => {
    const el = box(canvasElement)
    await expect(el).toHaveAttribute('role', 'region')
    await expect(el).toHaveAttribute('aria-roledescription', 'carousel')
    await expect(el).toHaveAttribute('aria-label', r.label)
    await waitFor(() => expect(fillState(canvasElement)).toBe('running'))
    await expect(counter(canvasElement)).toBe('1')
    await expect(canvasElement.querySelector('.reel')).toHaveAttribute('aria-live', 'off')
    await expect(canvasElement.querySelectorAll('.reel li[aria-hidden="true"]')).toHaveLength(REEL.length - 1)
    await waitFor(() => expect(counter(canvasElement)).toBe('2'), { timeout: OIP_DWELL_MS + 2000 })
    await expect(showing(canvasElement)).toBe('2')
    const bars = canvasElement.querySelectorAll('.prog button')
    await expect(bars[0]).toHaveAttribute('aria-current', 'false')
    await expect(bars[1]).toHaveAttribute('aria-current', 'true')
    await expect(bars[1].querySelector('i')).toHaveClass('run')
    await expect(getComputedStyle(bars[0].querySelector('i') as Element, '::after').transform).toBe(
      'matrix(1, 0, 0, 1, 0, 0)'
    )
  },
}

/**
 * Keyboard: Next is reachable with Tab and moves on with Enter, and the change
 * is announced. While keyboard focus is inside, the reel holds and the counter
 * says it is paused; leaving lets it carry on.
 */
export const KeyboardControlsAndHolds: Story = {
  render: () => reel,
  play: async ({ canvasElement }) => {
    await waitFor(() => expect(fillState(canvasElement)).toBe('running'))
    button(canvasElement, 'data-oip-prev').focus()
    await userEvent.tab()
    await userEvent.tab()
    await expect(button(canvasElement, 'data-oip-next')).toHaveFocus()
    await userEvent.keyboard('{Enter}')
    await expect(counter(canvasElement)).toBe('2')
    await expect(showing(canvasElement)).toBe('2')
    await expect(canvasElement.querySelector('.reel')).toHaveAttribute('aria-live', 'polite')
    await expect(box(canvasElement)).toHaveClass('paused')
    await expect(fillState(canvasElement)).toBe('paused')
    // The CSS reads the prefix from the counter.
    await expect(getComputedStyle(canvasElement.querySelector('.ct') as Element, '::before').content).toBe(
      `"${en.common.css.pausedPrefix}"`
    )
    // Back past Pause to Prev, which wraps from OIP-1 to OIP-11.
    await userEvent.keyboard('{Shift>}{Tab}{Tab}{/Shift}')
    await expect(button(canvasElement, 'data-oip-prev')).toHaveFocus()
    await userEvent.keyboard('{Enter}')
    await expect(counter(canvasElement)).toBe('1')
    await userEvent.keyboard('{Enter}')
    await expect(counter(canvasElement)).toBe('11')
    await expect(fillState(canvasElement)).toBe('paused')
    ;(document.activeElement as HTMLElement).blur()
    await waitFor(() => expect(fillState(canvasElement)).toBe('running'))
    await expect(box(canvasElement)).not.toHaveClass('paused')
  },
}

/** Prev wraps from OIP-1 to OIP-11; a bar jumps straight to its proposal. */
export const PrevWrapsAndBarsChoose: Story = {
  render: () => reel,
  play: async ({ canvasElement }) => {
    await waitFor(() => expect(fillState(canvasElement)).toBe('running'))
    await userEvent.click(button(canvasElement, 'data-oip-prev'))
    await expect(counter(canvasElement)).toBe('11')
    await expect(showing(canvasElement)).toBe('11')
    await userEvent.click(canvasElement.querySelectorAll('.prog button')[4])
    await expect(counter(canvasElement)).toBe('5')
    await expect(canvasElement.querySelectorAll('.prog button')[4]).toHaveAttribute('aria-current', 'true')
  },
}

/**
 * Pause holds the reel and turns into Play; Play lets it carry on. Clicked as
 * a mouse does, without focusing: keyboard focus inside would hold it anyway
 * (`KeyboardControlsAndHolds`).
 */
export const PauseButton: Story = {
  render: () => reel,
  play: async ({ canvasElement }) => {
    await waitFor(() => expect(fillState(canvasElement)).toBe('running'))
    const pause = button(canvasElement, 'data-oip-pause')
    await expect(pause).toHaveTextContent(r.pause)
    fireEvent.click(pause)
    await expect(pause).toHaveAttribute('aria-pressed', 'true')
    await expect(pause).toHaveTextContent(en.common.script.play)
    await expect(box(canvasElement)).toHaveClass('held')
    await expect(fillState(canvasElement)).toBe('paused')
    await sleep(300)
    await expect(counter(canvasElement)).toBe('1')
    fireEvent.click(pause)
    await expect(pause).toHaveAttribute('aria-pressed', 'false')
    await expect(pause).toHaveTextContent(r.pause)
    await waitFor(() => expect(fillState(canvasElement)).toBe('running'))
  },
}

/** A mouse over the bars holds the reel, and the counter says so. */
export const HoldsWhileBarsHovered: Story = {
  render: () => reel,
  play: async ({ canvasElement }) => {
    await waitFor(() => expect(fillState(canvasElement)).toBe('running'))
    const prog = canvasElement.querySelector('.prog') as HTMLElement
    fireEvent.pointerEnter(prog, { pointerType: 'mouse' })
    await waitFor(() => expect(fillState(canvasElement)).toBe('paused'))
    await expect(box(canvasElement)).toHaveClass('paused')
    fireEvent.pointerLeave(prog, { pointerType: 'mouse' })
    await waitFor(() => expect(fillState(canvasElement)).toBe('running'))
  },
}

/** Off screen, the reel holds; brought into view, it carries on. */
export const HoldsOffScreen: Story = {
  render: () => (
    <>
      <div style={{ height: '200vh' }} />
      {reel}
    </>
  ),
  play: async ({ canvasElement }) => {
    window.scrollTo(0, 0)
    await waitFor(() => expect(box(canvasElement)).toHaveClass('held'))
    await expect(fillState(canvasElement)).toBe('paused')
    box(canvasElement).scrollIntoView()
    await waitFor(() => expect(fillState(canvasElement)).toBe('running'))
    await expect(box(canvasElement)).not.toHaveClass('held')
  },
}

/** A hidden tab holds the reel where it is; coming back lets it carry on. */
export const HoldsInHiddenTab: Story = {
  render: () => reel,
  beforeEach: () => () => {
    // Back to the browser's own `document.hidden`.
    delete (document as { hidden?: boolean }).hidden
  },
  play: async ({ canvasElement }) => {
    await waitFor(() => expect(fillState(canvasElement)).toBe('running'))
    setTabHidden(true)
    await waitFor(() => expect(fillState(canvasElement)).toBe('paused'))
    await sleep(300)
    await expect(counter(canvasElement)).toBe('1')
    setTabHidden(false)
    await waitFor(() => expect(fillState(canvasElement)).toBe('running'))
  },
}

/**
 * Under reduced motion the reel never starts: no bar fills, nothing is hidden
 * from assistive technology and every proposal stays in the list (the CSS
 * shows the reference's static list of all eleven).
 */
export const StaticUnderReducedMotion: Story = {
  beforeEach: preferReducedMotion,
  render: () => reel,
  play: async ({ canvasElement }) => {
    await sleep(300)
    await expect(runBar(canvasElement)).toBeNull()
    await expect(canvasElement.querySelectorAll('.reel li[aria-hidden]')).toHaveLength(0)
    await expect(canvasElement.querySelectorAll('.reel li')).toHaveLength(REEL.length)
    await expect(canvasElement.querySelector('.reel')).toHaveAttribute('aria-live', 'polite')
    await expect(box(canvasElement)).not.toHaveClass('held')
    await expect(counter(canvasElement)).toBe('1')
  },
}

/** A `prefers-reduced-motion: reduce` list whose answer the story flips, telling listeners as the browser does. */
let flipReduce: (reduce: boolean) => void = () => {}

/**
 * Turning reduced motion on while the page is open stops the reel and exposes
 * every proposal again, as the CSS swaps to the static list; turning it off
 * starts it again.
 */
export const FollowsAPreferenceChange: Story = {
  render: () => reel,
  beforeEach: () => {
    const original = window.matchMedia
    const target = new EventTarget()
    let reduce = false
    window.matchMedia = (query: string) => {
      const list = original.call(window, query)
      if (!query.includes('prefers-reduced-motion: reduce')) return list
      return Object.create(list, {
        matches: { get: () => reduce },
        addEventListener: { value: target.addEventListener.bind(target) },
        removeEventListener: { value: target.removeEventListener.bind(target) },
      })
    }
    flipReduce = (value) => {
      reduce = value
      target.dispatchEvent(new Event('change'))
    }
    return () => {
      window.matchMedia = original
    }
  },
  play: async ({ canvasElement }) => {
    await waitFor(() => expect(fillState(canvasElement)).toBe('running'))
    flipReduce(true)
    await waitFor(() => expect(runBar(canvasElement)).toBeNull())
    await expect(canvasElement.querySelectorAll('.reel li[aria-hidden]')).toHaveLength(0)
    await expect(canvasElement.querySelector('.reel')).toHaveAttribute('aria-live', 'polite')
    flipReduce(false)
    await waitFor(() => expect(fillState(canvasElement)).toBe('running'))
    await expect(canvasElement.querySelectorAll('.reel li[aria-hidden="true"]')).toHaveLength(REEL.length - 1)
  },
}
