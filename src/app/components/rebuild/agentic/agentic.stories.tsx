import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { expect, fireEvent, userEvent, waitFor, within } from 'storybook/test'
import en from '@/i18n/messages/rebuild/en.json'
import { preferReducedMotion, sleep } from '../home/home-story-utils'
import { AgenticTerminal, SESSION_REST_MS } from './agentic-terminal'
import { VerifyDiagram, type VerifyLabels } from './agentic-illustrations'
import { VerifyWalk } from './verify-walk'
import './agentic.css'

/**
 * The Agentic page's client islands, each in the page's own markup and CSS:
 * the hero's coding-agent session and the verification walk.
 */
const meta = {
  title: 'Rebuild/Agentic/Islands',
  decorators: [
    (Story) => (
      // In a <main>, as on the page: the reference's step rules are `body main` compounds.
      <main>
        <div className="rb rb-agentic">
          <section className="section band-dark">
            <div className="rb-wrap" style={{ maxWidth: 720 }}>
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

const term = en.agentic.terminal
const PAUSED = en.common.css.paused

/** A short session in the page's markup: the prompt, a tool call, the agent's answer. */
const session = (
  <AgenticTerminal label={term.label}>
    <div className="tb cc-tb" aria-hidden="true">
      <i />
      <i />
      <i />
      <span>~/trading-agent</span>
      <em data-paused={PAUSED}>{term.example}</em>
    </div>
    <div className="cc-body" aria-hidden="true">
      <div className="cc-s cc-u">
        <span className="cc-p">❯</span>
        <span className="cc-type">buy ETH</span>
      </div>
      <div className="cc-s cc-t">
        <div className="cc-l">
          <i className="cc-d" />
          <b>Read</b>(references/params.md)
        </div>
        <div className="cc-r">
          <span className="cc-k">└</span>params
        </div>
      </div>
      <div className="cc-s cc-a cc-fin">
        <i className="cc-d" />
        live
      </div>
      <div className="cc-in">
        <span className="cc-p">❯</span>
        <span className="cc-caret" />
      </div>
    </div>
  </AgenticTerminal>
)

const terminal = (root: HTMLElement) => root.querySelector('[data-cc]') as HTMLElement
const typed = (root: HTMLElement) => root.querySelector('.cc-type')?.textContent ?? ''
/** What `em::after` draws: the paused label, or nothing. */
const pausedLabel = (root: HTMLElement) =>
  getComputedStyle(root.querySelector('.cc-tb em') as HTMLElement, '::after').content

/**
 * The paused state (SPEC RB-09): the session plays on its own, holds while
 * the pointer is over it with "· paused" in the title bar, and carries on
 * from where it stopped once the pointer leaves.
 */
export const SessionPausesOnHover: Story = {
  render: () => session,
  play: async ({ canvasElement }) => {
    const cc = terminal(canvasElement)
    await expect(cc).toHaveAttribute('role', 'img')
    await expect(cc).toHaveAccessibleName(term.label)
    await waitFor(() => expect(cc).toHaveClass('cc-run'))
    await waitFor(() => expect(typed(canvasElement).length).toBeGreaterThan(0), { timeout: 2000 })
    await expect(pausedLabel(canvasElement)).toBe('none')

    fireEvent.mouseEnter(cc)
    await expect(cc).toHaveClass('cc-paused')
    await expect(pausedLabel(canvasElement)).toBe(`"${PAUSED}"`)
    // Nothing moves, not even a beat that was already waiting (Codex review: the rest's
    // restart used to clear the paused session).
    const held = cc.innerHTML
    await sleep(1200)
    await expect(cc.innerHTML).toBe(held)

    fireEvent.mouseLeave(cc)
    await expect(cc).not.toHaveClass('cc-paused')
    await expect(pausedLabel(canvasElement)).toBe('none')
    await waitFor(() => expect(cc.innerHTML).not.toBe(held), { timeout: 3000 })
    // It reaches the end: every step shows, the pending one resolved.
    await waitFor(() => expect(cc.querySelectorAll('.cc-h')).toHaveLength(0), { timeout: 5000 })
    await expect(typed(canvasElement)).toBe('buy ETH')
  },
}

/**
 * Paused during the rest after the session ends, it stays finished on screen
 * however long the pointer stays, instead of restarting under it (Codex review).
 */
export const SessionPausedAtRestStaysFinished: Story = {
  render: () => session,
  play: async ({ canvasElement }) => {
    const cc = terminal(canvasElement)
    await waitFor(() => expect(cc).toHaveClass('cc-run'))
    await waitFor(() => expect(cc.querySelectorAll('.cc-h')).toHaveLength(0), { timeout: 6000 })
    await waitFor(() => expect(typed(canvasElement)).toBe('buy ETH'))
    fireEvent.mouseEnter(cc)
    await sleep(SESSION_REST_MS + 500)
    await expect(typed(canvasElement)).toBe('buy ETH')
    await expect(cc.querySelectorAll('.cc-h')).toHaveLength(0)
    fireEvent.mouseLeave(cc)
  },
}

/**
 * The terminal is drawn as the home page's Build with AI one (design QA, 16 Dec):
 * square, the site's mono stack at 12.8px/1.7, a 43px title bar with 9px dots.
 */
export const TerminalMatchesHome: Story = {
  render: () => session,
  play: async ({ canvasElement }) => {
    const cc = terminal(canvasElement)
    const style = getComputedStyle(cc)
    await expect(style.borderRadius).toBe('0px')
    // The family is not asserted: Storybook's preview head forces Montserrat on every div.
    await expect([style.fontSize, style.lineHeight]).toEqual(['12.8px', `${12.8 * 1.7}px`])
    await expect((cc.querySelector('.cc-tb') as HTMLElement).getBoundingClientRect().height).toBe(43)
    await expect(getComputedStyle(cc.querySelector('.cc-tb i') as HTMLElement).width).toBe('9px')
    for (const box of cc.querySelectorAll('.cc-u, .cc-in')) await expect(getComputedStyle(box).borderRadius).toBe('0px')
  },
}

/** Under reduced motion the session never plays: the finished one stays, and never says paused. */
export const SessionStillUnderReducedMotion: Story = {
  beforeEach: preferReducedMotion,
  render: () => session,
  play: async ({ canvasElement }) => {
    const cc = terminal(canvasElement)
    await sleep(800)
    await expect(cc).not.toHaveClass('cc-run')
    await expect(typed(canvasElement)).toBe('buy ETH')
    await expect(cc.querySelectorAll('.cc-h')).toHaveLength(0)
    fireEvent.mouseEnter(cc)
    await expect(cc).not.toHaveClass('cc-paused')
  },
}

const v = en.agentic.verify
const labels: VerifyLabels = {
  agent: { children: en.agentic.label.agent },
  tool: { children: 'ORBS AGENTIC TOOL' },
  oracle: { children: v.diagram.oracle },
  contracts: { children: v.diagram.contracts },
  decides: { children: v.diagram.decides },
  submits: { children: v.diagram.submits },
  checks: { children: v.diagram.checks },
  enforces: { children: v.diagram.enforces },
}
const STEPS = [
  { who: { children: v.agent.who }, title: { children: v.agent.title }, body: { children: v.agent.body } },
  { who: { children: 'Orbs Agentic tool' }, title: { children: v.tool.title }, body: { children: v.tool.body } },
  { who: { children: v.oracle.who }, title: { children: v.oracle.title }, body: { children: v.oracle.body } },
  { who: { children: v.contracts.who }, title: { children: v.contracts.title }, body: { children: v.contracts.body } },
]

const walk = (
  <VerifyWalk steps={STEPS} prev={{ text: en.common.script.previousStep }} next={{ text: en.common.script.nextStep }}>
    <VerifyDiagram diagram="wide" labels={labels} />
    <VerifyDiagram diagram="tall" labels={labels} />
  </VerifyWalk>
)

const items = (root: HTMLElement) => [...root.querySelectorAll<HTMLElement>('.ip-flow > div')]
const diagramSteps = (root: HTMLElement) =>
  [...root.querySelectorAll('svg.sg')].map((svg) => svg.getAttribute('data-step'))

/**
 * Verification: once mounted the steps are buttons with a Previous / Next
 * bar, and the diagram follows the current step; the oracle's orb turns.
 */
export const VerificationWalk: Story = {
  render: () => walk,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const next = await canvas.findByRole('button', { name: new RegExp(en.common.script.nextStep) })
    const prev = canvas.getByRole('button', { name: en.common.script.previousStep })
    const lis = items(canvasElement)
    await expect(canvasElement.querySelector('.ip-flow')).toHaveClass('r16-steps-on')
    for (const li of lis) {
      await expect(li).toHaveAttribute('role', 'button')
      await expect(li).toHaveAttribute('tabindex', '0')
    }

    await userEvent.click(lis[2])
    await waitFor(() => expect(diagramSteps(canvasElement)).toEqual(['2', '2']))
    await expect(lis[2]).toHaveClass('on')
    await expect(canvasElement.querySelector('.r23-at')).toHaveTextContent('3 / 4')
    // The rule over each step lights up to the current one (reference r21a.css).
    const rule = (li: HTMLElement) => getComputedStyle(li).borderTopColor
    await expect(getComputedStyle(lis[0]).borderTopWidth).toBe('1px')
    await waitFor(() => expect(rule(lis[2])).toBe('rgb(51, 70, 242)'))
    await waitFor(() => expect(rule(lis[0])).toBe('rgb(51, 70, 242)'))
    await waitFor(() => expect(rule(lis[3])).toBe('rgb(212, 213, 218)'))

    await userEvent.click(next)
    await waitFor(() => expect(diagramSteps(canvasElement)).toEqual(['3', '3']))
    await expect(next).toBeDisabled()

    lis[0].focus()
    await userEvent.keyboard('{Enter}')
    await waitFor(() => expect(diagramSteps(canvasElement)).toEqual(['0', '0']))
    await expect(prev).toBeDisabled()

    const orb = canvasElement.querySelector('.r21-geo') as SVGGElement
    await expect(orb.querySelectorAll('line.e')).toHaveLength(30)
    await expect(orb.querySelectorAll('circle.v')).toHaveLength(12)
    const first = orb.querySelector('line.e')?.getAttribute('x1')
    await waitFor(() => expect(orb.querySelector('line.e')?.getAttribute('x1')).not.toBe(first), { timeout: 2000 })
  },
}

/**
 * On a phone the diagram sits above the steps, so a step picked low on the
 * screen would change a picture the reader cannot see: the jump scrolls the
 * diagram into view, as dSPOT's signing walk does (it used to scroll to the step).
 */
export const VerificationJumpShowsDiagramOnPhone: Story = {
  parameters: {
    viewport: { options: { phone390: { name: 'Phone 390', styles: { width: '390px', height: '844px' } } } },
  },
  globals: { viewport: { value: 'phone390' } },
  render: () => (
    <>
      <div style={{ height: '60vh' }} />
      {walk}
      <div style={{ height: '150vh' }} />
    </>
  ),
  play: async ({ canvasElement }) => {
    await expect(window.innerWidth).toBeLessThan(760)
    const lis = items(canvasElement)
    await waitFor(() => expect(lis[3]).toHaveAttribute('role', 'button'))
    lis[3].scrollIntoView({ block: 'start' })
    await sleep(300)
    const diagram = canvasElement.querySelector('.r10-vf') as HTMLElement
    await expect(diagram.getBoundingClientRect().bottom).toBeLessThan(0)

    await userEvent.click(lis[3])
    await waitFor(() => expect(diagramSteps(canvasElement)).toEqual(['3', '3']))
    // Wait for the smooth scroll to land on the diagram, below the site header.
    await waitFor(() => expect(Math.round(diagram.getBoundingClientRect().top)).toBe(76), { timeout: 3000 })
    await sleep(400)
    await expect(diagramSteps(canvasElement)).toEqual(['3', '3'])
  },
}

/** Under reduced motion the diagram stays whole, whichever step is picked, and the orb holds still. */
export const VerificationStillUnderReducedMotion: Story = {
  beforeEach: preferReducedMotion,
  render: () => walk,
  play: async ({ canvasElement }) => {
    const lis = items(canvasElement)
    await waitFor(() => expect(lis[1]).toHaveAttribute('role', 'button'))
    await userEvent.click(lis[1])
    await waitFor(() => expect(lis[1]).toHaveClass('on'))
    await expect(diagramSteps(canvasElement)).toEqual([null, null])
    const orb = canvasElement.querySelector('.r21-geo') as SVGGElement
    const first = orb.querySelector('line.e')?.getAttribute('x1')
    await sleep(600)
    await expect(orb.querySelector('line.e')?.getAttribute('x1')).toBe(first)
  },
}
