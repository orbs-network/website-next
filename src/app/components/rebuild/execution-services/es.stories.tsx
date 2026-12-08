import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { expect, waitFor } from 'storybook/test'
import en from '@/i18n/messages/rebuild/en.json'
import { preferReducedMotion, sleep } from '../home/home-story-utils'
import { LAMBDA_FRAMES, LAMBDA_LOOP_MS, LambdaRun } from './lambda-run'
import { LANG_CYCLE_MS, LangCycle } from './lang-cycle'
import './execution-services.css'

/** The Execution Services page's two client islands, in the page's own markup and CSS. */
const meta = {
  title: 'Rebuild/Execution Services/Islands',
  decorators: [
    (Story) => (
      <div className="rb rb-es">
        <section className="rvb-sec">
          <div className="rb-wrap" style={{ maxWidth: 560 }}>
            <Story />
          </div>
        </section>
      </div>
    ),
  ],
} satisfies Meta

export default meta
type Story = StoryObj<typeof meta>

const app = en['execution-services'].lambda.app
const script = {
  ready: en.common.script.ready,
  running: en.common.script.running,
  waiting: en.common.script.waitingForEvent,
  received: en.common.script.eventReceived,
  runningFunction: en.common.script.runningFunction,
  completed: en.common.script.runCompleted,
}

/** The Lambda panel as the server renders it: the finished run. */
const lambda = (
  <LambdaRun label={app.label} script={script}>
    <div className="rvb-app-in">
      <div className="rvb-app-head">
        <span>{app.title}</span>
        <span className="rvb-st" data-st="" data-s="idle">
          {app.ready}
        </span>
      </div>
      <div className="rvb-tiles">
        <div className="rvb-tile">
          <small>{app.trigger}</small>
          <b>{app.onchainEvent}</b>
        </div>
        <div className="rvb-tile fn">
          <small>{app.function}</small>
          <b>{app.runFunction}</b>
        </div>
      </div>
      <div className="rvb-code">
        {['a', 'b', 'c', 'd'].map((l) => (
          <span key={l} className="ln">
            {l}
          </span>
        ))}
      </div>
      <div className="rvb-run">
        <span data-run="">
          <b>✓</b>
          {script.completed}
        </span>
        <span className="rvb-dots">
          {[0, 1, 2, 3, 4].map((i) => (
            <i key={i} className="on" />
          ))}
        </span>
      </div>
    </div>
  </LambdaRun>
)

const status = (root: HTMLElement) => root.querySelector('[data-st]') as HTMLElement
const runLine = (root: HTMLElement) => root.querySelector('[data-run]') as HTMLElement
const lit = (root: HTMLElement, sel: string) => [...root.querySelectorAll(sel)].map((el) => el.classList.contains('on'))
/** When each frame of the run lands, from the start of a loop. */
const T = LAMBDA_FRAMES.map((f) => f.t)

/**
 * On screen the run plays: waiting, the event lights the trigger, the function
 * runs line by line, and it completes with every dot lit.
 */
export const LambdaRunPlays: Story = {
  render: () => lambda,
  play: async ({ canvasElement }) => {
    const panel = canvasElement.querySelector('[data-rvb-lambda]') as HTMLElement
    await expect(panel).toHaveAttribute('role', 'img')
    await expect(panel).toHaveAccessibleName(app.label)

    await waitFor(() => expect(runLine(canvasElement)).toHaveTextContent(script.waiting), { timeout: 800 })
    await expect(status(canvasElement)).toHaveAttribute('data-s', 'idle')
    await expect(lit(canvasElement, '.rvb-dots i')).toEqual([false, false, false, false, false])

    await waitFor(() => expect(runLine(canvasElement)).toHaveTextContent(script.received), { timeout: T[1] + 400 })
    await expect(lit(canvasElement, '.rvb-tile')).toEqual([true, false])

    await waitFor(() => expect(status(canvasElement)).toHaveTextContent(script.running), { timeout: 1400 })
    await expect(status(canvasElement)).toHaveAttribute('data-s', 'run')
    await expect(lit(canvasElement, '.rvb-tile')).toEqual([false, true])
    await expect(lit(canvasElement, '.rvb-code .ln')).toEqual([true, false, false, false])
    await expect(runLine(canvasElement)).toHaveTextContent(script.runningFunction)

    await waitFor(() => expect(lit(canvasElement, '.rvb-code .ln')).toEqual([false, false, true, false]), {
      timeout: 2000,
    })

    await waitFor(() => expect(runLine(canvasElement)).toHaveTextContent(`✓${script.completed}`), { timeout: 1400 })
    await expect(runLine(canvasElement).querySelector('b')).toHaveTextContent('✓')
    await expect(status(canvasElement)).toHaveTextContent(script.ready)
    await expect(status(canvasElement)).toHaveAttribute('data-s', 'idle')
    await expect(lit(canvasElement, '.rvb-tile')).toEqual([false, false])
    await expect(lit(canvasElement, '.rvb-code .ln')).toEqual([false, false, false, false])
    await expect(lit(canvasElement, '.rvb-dots i')).toEqual([true, true, true, true, true])
  },
}

/** Reduced motion: the finished run stays, as the server rendered it. */
export const LambdaStillUnderReducedMotion: Story = {
  render: () => lambda,
  beforeEach: preferReducedMotion,
  play: async ({ canvasElement }) => {
    await sleep(T[2] + 300)
    await expect(runLine(canvasElement)).toHaveTextContent(`✓${script.completed}`)
    await expect(status(canvasElement)).toHaveAttribute('data-s', 'idle')
    await expect(lit(canvasElement, '.rvb-dots i')).toEqual([true, true, true, true, true])
    expect(LAMBDA_LOOP_MS).toBeGreaterThan(T[5])
  },
}

const langs = (
  <LangCycle>
    <span className="on">Python</span>
    <span>JavaScript</span>
    <span>Go</span>
  </LangCycle>
)

/** On screen, the VM example's languages light in turn. */
export const LanguagesCycle: Story = {
  render: () => langs,
  play: async ({ canvasElement }) => {
    await expect(lit(canvasElement, '.rvb-lang span')).toEqual([true, false, false])
    await waitFor(() => expect(lit(canvasElement, '.rvb-lang span')).toEqual([false, true, false]), {
      timeout: LANG_CYCLE_MS + 1500,
    })
  },
}

/** Reduced motion: Python stays lit. */
export const LanguagesStillUnderReducedMotion: Story = {
  render: () => langs,
  beforeEach: preferReducedMotion,
  play: async ({ canvasElement }) => {
    await sleep(LANG_CYCLE_MS + 500)
    await expect(lit(canvasElement, '.rvb-lang span')).toEqual([true, false, false])
  },
}

/**
 * The VM heartbeat draws its line at full width inside the 120px window, so
 * the loop scrolls rather than sliding out and snapping back. The reference
 * squeezes it to 120px with its blanket `svg { max-width: 100% }`.
 */
export const HeartbeatDrawsAtFullWidth: Story = {
  render: () => (
    <div className="rvb-docker">
      <span className="rvb-beat">
        <svg viewBox="0 0 240 26" aria-hidden="true">
          <path d="M0 13 H30 L36 4 L42 22 L48 13 H150 L156 4 L162 22 L168 13 H240" />
        </svg>
      </span>
    </div>
  ),
  play: async ({ canvasElement }) => {
    const beat = canvasElement.querySelector('.rvb-beat') as HTMLElement
    await expect(beat.getBoundingClientRect().width).toBe(120)
    await expect(beat.querySelector('svg')!.getBoundingClientRect().width).toBe(240)
  },
}
