import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { expect, fireEvent, userEvent, waitFor, within } from 'storybook/test'
import en from '@/i18n/messages/rebuild/en.json'
import { SwipeRow } from '../swipe-row'
import { WrapNote } from '../wrap-note'
import { DspotSphere } from './dspot-sphere'
import { ProductCard, SwapArt } from './product-cards'
import { SignWalk } from './sign-walk'
import './dspot.css'

/**
 * The dSPOT page's client islands, each in the page's own markup and CSS.
 * The stories run at a phone's width, where the tables and guide cards
 * overflow and the swipe cues show.
 */
const meta = {
  title: 'Rebuild/dSPOT/Islands',
  parameters: {
    viewport: { options: { phone390: { name: 'Phone 390', styles: { width: '390px', height: '844px' } } } },
  },
  globals: { viewport: { value: 'phone390' } },
  decorators: [
    (Story) => (
      <div className="rb rb-dspot">
        <section className="rvb-sec">
          <div className="rb-wrap">
            <Story />
          </div>
        </section>
      </div>
    ),
  ],
} satisfies Meta

export default meta
type Story = StoryObj<typeof meta>

const STEPS = (['signs', 'executes', 'checks'] as const).map((k) => ({
  kicker: { children: en.dspot.sign[k].kicker },
  title: { children: en.dspot.sign[k].title },
  body: { children: en.dspot.sign[k].body },
}))

const signWindow = (root: HTMLElement) => root.querySelector('[data-r16-sign]') as HTMLElement
const steps = (root: HTMLElement) => [...root.querySelectorAll<HTMLLIElement>('#rvbSteps > li')]

/**
 * Signing: once mounted the steps are buttons with a Previous / Next bar; a
 * jump moves the window through its stages and the bar's position, and holds.
 */
export const SigningWalk: Story = {
  render: () => (
    <SignWalk
      steps={STEPS}
      windowLabel={en.dspot.sign.window.label}
      prev={{ text: en.common.script.previousStep }}
      next={{ text: en.common.script.nextStep }}
    >
      <div className="bar">
        <span className="t">{en.dspot.sign.window.title}</span>
      </div>
      <div className="ft">{en.dspot.sign.window.foot}</div>
    </SignWalk>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const next = await canvas.findByRole('button', { name: new RegExp(en.common.script.nextStep) })
    const prev = canvas.getByRole('button', { name: en.common.script.previousStep })
    const lis = steps(canvasElement)
    await expect(canvasElement.querySelector('#rvbSteps')).toHaveClass('r16-steps-on')
    for (const li of lis) {
      await expect(li).toHaveAttribute('role', 'button')
      await expect(li).toHaveAttribute('tabindex', '0')
    }
    await expect(signWindow(canvasElement)).toHaveAttribute('role', 'img')
    await expect(signWindow(canvasElement)).toHaveAccessibleName(en.dspot.sign.window.label)

    await userEvent.click(lis[2])
    await waitFor(() => expect(signWindow(canvasElement).className).toBe('rvb-signwin play s2 s3'))
    await expect(lis[2]).toHaveClass('on')
    await expect(canvasElement.querySelector('.r23-at')).toHaveTextContent('3 / 3')
    await expect(next).toBeDisabled()

    await userEvent.click(prev)
    await waitFor(() => expect(signWindow(canvasElement).className).toBe('rvb-signwin play s2'))
    await expect(canvasElement.querySelector('.r23-at')).toHaveTextContent('2 / 3')
    await expect(lis[1]).toHaveClass('on')
    await expect(lis[2]).not.toHaveClass('on')

    // Enter and Space on a step jump to it, like a click.
    lis[0].focus()
    await userEvent.keyboard('{Enter}')
    await waitFor(() => expect(signWindow(canvasElement).className).toBe('rvb-signwin play'))
    await expect(prev).toBeDisabled()
    lis[1].focus()
    await userEvent.keyboard(' ')
    await waitFor(() => expect(canvasElement.querySelector('.r23-at')).toHaveTextContent('2 / 3'))
  },
}

/**
 * On a phone a jump scrolls the signed order into view. The step picked must
 * still be the one shown when the smooth scroll ends, however far it went
 * (Codex review: the reference's pin let the scroll walk on to step 3).
 */
export const SigningJumpHoldsOnPhone: Story = {
  render: () => (
    <>
      <div style={{ height: '60vh' }} />
      <SignWalk
        steps={STEPS}
        windowLabel={en.dspot.sign.window.label}
        prev={{ text: en.common.script.previousStep }}
        next={{ text: en.common.script.nextStep }}
      >
        <div className="bar">
          <span className="t">{en.dspot.sign.window.title}</span>
        </div>
        <div style={{ height: 420 }} />
      </SignWalk>
      <div style={{ height: '150vh' }} />
    </>
  ),
  play: async ({ canvasElement }) => {
    await expect(window.innerWidth).toBeLessThan(760)
    const lis = steps(canvasElement)
    await waitFor(() => expect(lis[0]).toHaveAttribute('role', 'button'))
    // Bring the steps into view, then pick the first: the order window is far below.
    lis[0].scrollIntoView({ block: 'center' })
    await new Promise((r) => setTimeout(r, 300))
    const before = window.scrollY
    await userEvent.click(lis[0])
    await waitFor(() => expect(window.scrollY).toBeGreaterThan(before + window.innerHeight * 0.35), {
      timeout: 3000,
    })
    // Let the scroll finish and settle.
    await new Promise((r) => setTimeout(r, 1200))
    await expect(signWindow(canvasElement).className).toBe('rvb-signwin play')
    await expect(lis[0]).toHaveClass('on')
    await expect(canvasElement.querySelector('.r23-at')).toHaveTextContent('1 / 3')
  },
}

/**
 * On a phone the signed order sits below its steps, so the scroll does not
 * drive the walk (it would reach step 3 before the order is on screen): it
 * holds at step 1 however far the reader scrolls, and Next moves it. The bar
 * never floats over the text (design QA, 16 Dec): it stays in its place, and
 * a jump leaves it on screen.
 */
export const SigningIgnoresScrollOnPhone: Story = {
  render: () => (
    <>
      <div style={{ height: '60vh' }} />
      <SignWalk
        steps={STEPS}
        windowLabel={en.dspot.sign.window.label}
        prev={{ text: en.common.script.previousStep }}
        next={{ text: en.common.script.nextStep }}
      >
        <div className="bar">
          <span className="t">{en.dspot.sign.window.title}</span>
        </div>
        <div style={{ height: 420 }} />
      </SignWalk>
      <div style={{ height: '150vh' }} />
    </>
  ),
  play: async ({ canvasElement }) => {
    await expect(window.innerWidth).toBeLessThan(760)
    const lis = steps(canvasElement)
    await waitFor(() => expect(lis[0]).toHaveAttribute('role', 'button'))
    await waitFor(() => expect(signWindow(canvasElement).className).toBe('rvb-signwin play'))
    // Scroll the steps up past the middle of the screen, then the order into view.
    for (const li of lis) {
      li.scrollIntoView({ block: 'start' })
      await new Promise((r) => setTimeout(r, 200))
      await expect(canvasElement.querySelector('.r23-float')).toBeNull()
    }
    signWindow(canvasElement).scrollIntoView({ block: 'center' })
    await new Promise((r) => setTimeout(r, 300))
    await expect(signWindow(canvasElement).className).toBe('rvb-signwin play')
    await expect(canvasElement.querySelector('.r23-at')).toHaveTextContent('1 / 3')
    await expect(canvasElement.querySelector('.r23-float')).toBeNull()

    const next = within(canvasElement).getByRole('button', { name: new RegExp(en.common.script.nextStep) })
    await userEvent.click(next)
    await waitFor(() => expect(signWindow(canvasElement).className).toBe('rvb-signwin play s2'))
    // The jump brings the order on screen, where the reader sees the stage change.
    await new Promise((r) => setTimeout(r, 1200))
    const box = signWindow(canvasElement).getBoundingClientRect()
    await expect(box.top).toBeGreaterThanOrEqual(0)
    await expect(box.bottom).toBeLessThanOrEqual(window.innerHeight)
    const bar = (canvasElement.querySelector('.r23-stepnav') as HTMLElement).getBoundingClientRect()
    await expect(bar.top).toBeGreaterThanOrEqual(box.bottom)
    await expect(bar.bottom).toBeLessThanOrEqual(window.innerHeight)
    await expect(canvasElement.querySelector('.r23-float')).toBeNull()
  },
}

/**
 * The Swap Aggregator's card, in the card shared with Institutional: its
 * routes take turns as the best quote, with their labels, and the lit route
 * is the one drawn in the accent (it used to stay on the first).
 */
export const RoutesCycle: Story = {
  render: () => (
    <div className="pc-row">
      <ProductCard
        href="#swap"
        art={<SwapArt solverQuote={{ children: en.dspot.modules.swap.solverQuote }} live />}
        kicker={{ children: en.dspot.modules.swap.kicker }}
        name={{ children: 'Swap Aggregator' }}
        body={{ children: en.dspot.modules.swap.body }}
        link={{ children: 'Swap Aggregator' }}
      />
    </div>
  ),
  play: async ({ canvasElement }) => {
    const card = canvasElement.querySelector('.pc-card') as HTMLElement
    await expect(getComputedStyle(card).padding).toBe('28px')
    await expect((canvasElement.querySelector('.pc-ill') as HTMLElement).offsetHeight).toBe(150)

    const all = () => [...canvasElement.querySelectorAll('.rt')]
    const routes = () => all().map((r) => r.classList.contains('on'))
    const labels = () => [...canvasElement.querySelectorAll('[data-q]')].map((r) => r.classList.contains('best'))
    const widths = () => all().map((r) => getComputedStyle(r).strokeWidth)
    await waitFor(() => expect(routes()).toEqual([true, false, false]))
    await expect(labels()).toEqual([true, false, false])
    await waitFor(() => expect(routes()).toEqual([false, true, false]), { timeout: 3000 })
    await expect(labels()).toEqual([false, true, false])
    // The stroke eases over 0.4s; the lit route is the second now.
    await waitFor(() => expect(widths()).toEqual(['1.3px', '2.2px', '1.3px']), { timeout: 1500 })
  },
}

/** The sphere turns: its edges move between frames. */
export const SphereTurns: Story = {
  render: () => (
    <div className="rvb-sphere" style={{ maxWidth: 460 }}>
      <DspotSphere />
    </div>
  ),
  play: async ({ canvasElement }) => {
    const g = canvasElement.querySelector('[data-g]') as SVGGElement
    await expect(g.querySelectorAll('line.e')).toHaveLength(120)
    await expect(g.querySelectorAll('circle.v')).toHaveLength(42)
    const first = g.querySelector('line.e')?.getAttribute('x1')
    await expect(first).toBe('152.8')
    await waitFor(() => expect(g.querySelector('line.e')?.getAttribute('x1')).not.toBe(first), { timeout: 2000 })
  },
}

const table = (rows: number) => (
  <table className="compare cm-table">
    <thead>
      <tr>
        <th />
        <th className="us">Orbs dSPOT</th>
        <th>{en.dspot.compare.competitorA}</th>
        <th>{en.dspot.compare.competitorB}</th>
        <th>{en.dspot.compare.competitorC}</th>
      </tr>
    </thead>
    <tbody>
      {Array.from({ length: rows }, (_, i) => (
        <tr key={i}>
          <th scope="row">{en.dspot.compare.rows.regularWallet}</th>
          {[0, 1, 2, 3].map((c) => (
            <td key={c} className={c === 0 ? 'us cm-cell' : 'cm-cell'}>
              <span className="cm cm-y" role="img" aria-label={en.dspot.compare.mark.supported}>
                ✓
              </span>
            </td>
          ))}
        </tr>
      ))}
    </tbody>
  </table>
)

/**
 * The comparison: the key table overflows and gets the "Swipe to compare" cue
 * and the fading edge until it is scrolled to the end; the full table's cue
 * shows once its disclosure is opened.
 */
export const CompareSwipe: Story = {
  render: () => (
    <>
      <SwipeRow kind="table" className="compare-wrap r7-key" swipeLabel={en.common.script.swipeToCompare}>
        {table(2)}
      </SwipeRow>
      <details className="r7-full">
        <summary>{en.dspot.compare.showFull}</summary>
        <SwipeRow kind="table" className="compare-wrap" swipeLabel={en.common.script.swipeToCompare}>
          {table(4)}
        </SwipeRow>
      </details>
    </>
  ),
  play: async ({ canvasElement }) => {
    const [keyBox, fullBox] = [...canvasElement.querySelectorAll<HTMLElement>('.rb-carousel-fade')]
    const [keyCue, fullCue] = [...canvasElement.querySelectorAll<HTMLElement>('.rb-swipe-cue')]
    await waitFor(() => expect(keyCue).toHaveClass('on'))
    await expect(keyCue).toHaveClass('is-table')
    await expect(keyCue).toHaveTextContent(en.common.script.swipeToCompare)
    await expect(keyCue.querySelector('.n')).toBeNull()
    await expect(keyBox).toHaveClass('more')
    await expect(fullCue).not.toBeVisible()

    const row = keyBox.querySelector('.compare-wrap') as HTMLElement
    row.scrollLeft = row.scrollWidth
    fireEvent.scroll(row)
    await waitFor(() => expect(keyBox).not.toHaveClass('more'))
    await expect(keyCue).toHaveClass('moved')

    await userEvent.click(within(canvasElement).getByText(en.dspot.compare.showFull))
    await waitFor(() => expect(fullCue).toBeVisible())
    await expect(fullCue).toHaveClass('on')
    await expect(fullBox).toHaveClass('more')
  },
}

/** The guide cards' cue counts the cards ("1 / 4"). */
export const GuidesSwipe: Story = {
  render: () => (
    <SwipeRow className="grid g4" swipeLabel={en.common.script.swipe}>
      {(['react', 'wallets', 'typescript', 'agents'] as const).map((id) => (
        <a key={id} className="x-link guide-card" href="#guide">
          <span className="k">{en.dspot.guides[id].kicker}</span>
          <h4>{en.dspot.guides[id].title}</h4>
          <span className="link-arrow">{en.dspot.guides.read}</span>
        </a>
      ))}
    </SwipeRow>
  ),
  play: async ({ canvasElement }) => {
    const cue = canvasElement.querySelector('.rb-swipe-cue') as HTMLElement
    await waitFor(() => expect(cue).toHaveClass('on'))
    await expect(cue).not.toHaveClass('is-table')
    await expect(cue.querySelector('.n')).toHaveTextContent('1 / 4')
  },
}

/**
 * "Built for best execution" on a phone: the shared carousel (SwipeRow, carousel.css)
 * (design QA, 16 Dec), with no scrollbar of its own; the count follows a swipe.
 */
export const BestExecutionSwipe: Story = {
  render: () => (
    <SwipeRow className="feature-grid r13-fg3 r15-row rvb-best" swipeLabel={en.common.script.swipe}>
      {(['pricing', 'custody', 'settlement'] as const).map((id) => (
        <div key={id}>
          <div className="r15-ill" />
          <h4>{en.dspot.best[id].title}</h4>
          <p>{en.dspot.best[id].body}</p>
        </div>
      ))}
    </SwipeRow>
  ),
  play: async ({ canvasElement }) => {
    const row = canvasElement.querySelector('.rvb-best') as HTMLElement
    const cue = canvasElement.querySelector('.rb-swipe-cue') as HTMLElement
    await expect(row).toHaveClass('rb-carousel-row')
    // One card width: the page's two-column `.feature-grid` rule ties the strip's and must not apply.
    const widths = Array.from(row.children, (c) => Math.round(c.getBoundingClientRect().width))
    await expect(new Set(widths).size).toBe(1)
    await waitFor(() => expect(cue).toHaveClass('on'))
    await expect(cue.querySelector('.n')).toHaveTextContent('1 / 3')
    await expect(getComputedStyle(row).scrollbarWidth).toBe('none')
    // No room taken by a scrollbar under the cards.
    await expect(row.offsetHeight - row.clientHeight).toBe(0)
    row.scrollLeft = row.scrollWidth
    await waitFor(() => expect(cue.querySelector('.n')).toHaveTextContent('3 / 3'))
  },
}

/** The hero note stacks (and drops its "/") once its two parts no longer fit on one line. */
export const HeroNoteWraps: Story = {
  render: () => (
    <div className="rvb-hero">
      <div className="hero">
        <div data-testid="narrow" style={{ width: 200 }}>
          <WrapNote className="sub-note">
            <a className="x-link link-quiet" href="#demo">
              {en.dspot.hero.liveDemo}
            </a>
            <span aria-hidden="true">/</span>
            <span>{en.dspot.hero.runningPerps.replace(/<\/?t0>/g, '')}</span>
          </WrapNote>
        </div>
      </div>
    </div>
  ),
  play: async ({ canvasElement }) => {
    const note = canvasElement.querySelector('.sub-note') as HTMLElement
    await waitFor(() => expect(note).toHaveClass('r16b-wrapped'))
    const box = canvasElement.querySelector('[data-testid="narrow"]') as HTMLElement
    box.style.width = '900px'
    await waitFor(() => expect(note).not.toHaveClass('r16b-wrapped'))
  },
}
