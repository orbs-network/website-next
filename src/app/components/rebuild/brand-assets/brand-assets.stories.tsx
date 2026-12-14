import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { expect, userEvent, waitFor, within } from 'storybook/test'
import en from '@/i18n/messages/rebuild/en.json'
import { AccCarousel } from './acc-carousel'
import { CopyIcon, RailIcon } from './brand-icons'
import { PRIMARY_SWATCHES, SECONDARY_SWATCHES, type Swatch } from './brand-model'
import { BrandRoot, type BrandMessages } from './brand-root'
import { LogoPicker } from './logo-picker'
import { Orbit } from './orbit'
import './brand-assets.css'

const b = en['brand-assets']
const script = en.common.script
const w = (text: string) => ({ text })

const MESSAGES: BrandMessages = {
  copied: w(script.copied),
  selectToCopy: w(script.selectToCopy),
  hexCopied: w(script.hexCopied),
  gradientCopied: w(script.gradientCopied),
  copyFailed: w(script.copyFailed),
  svgCopied: w(script.svgCopied),
  linkCopied: w(script.linkCopied),
  shareTitle: w(script.brandShareTitle),
}

const swatch = ({ id, hex }: Swatch) => (
  <button key={id} type="button" className="sw" data-hex={hex} aria-label={b.colour.swatches[id].copy}>
    <span className="c" style={{ background: hex }} />
    <span className="t">
      <span className="tn">
        <b>{b.colour.swatches[id].name}</b>
        <em data-copied={en.common.css.copiedSuffix}>{hex}</em>
      </span>
      <CopyIcon />
    </span>
  </button>
)

/** What was last written to the clipboard: the stories stand in for it, so they need no permission. */
const clipboard = { text: '' }

/**
 * The Brand assets page's interactive parts, in the page's own CSS: the orbit,
 * the logo picker, the colour scroller, the swatches' copy and toast, and the
 * contents rail. The server-rendered sections between them are the node
 * tests' (`brand-model.test.ts`).
 */
function BrandWidgets() {
  return (
    <BrandRoot className="rb-bk" messages={MESSAGES}>
      <div id="top">
        <div className="hero">
          <div className="wrap">
            <div>
              <h1>Brand assets</h1>
            </div>
            <div className="art">
              <Orbit label={w(b.hero.orbitLabel)} />
            </div>
          </div>
        </div>
        <div className="wrap layout">
          <div className="main">
            <section id="logo">
              <div className="wrap">
                <LogoPicker
                  words={{
                    layout: w(b.logo.layout),
                    background: w(b.logo.background),
                    color: w(b.logo.color),
                    horizontal: w(b.logo.horizontal),
                    stacked: w(b.logo.stacked),
                    mark: w(b.logo.mark),
                    light: w(b.logo.light),
                    dark: w(b.logo.dark),
                    mono: w(b.logo.mono),
                    copySvg: w(b.logo.copySvg),
                    downloadAll: w(b.logo.downloadAll),
                    previewAlt: w(b.logo.previewAlt),
                    svgCopied: w(script.svgCopied),
                    copyFailed: w(script.copyFailed),
                  }}
                />
              </div>
            </section>
            <section id="colour">
              <div className="wrap">
                <AccCarousel label={w(b.colour.secondary)}>
                  <div>
                    <h3 className="s sub-h">{b.colour.primary}</h3>
                    <div className="big3">{PRIMARY_SWATCHES.map(swatch)}</div>
                  </div>
                  <div>
                    <h3 className="s sub-h">{b.colour.secondary}</h3>
                    <div className="small3">{SECONDARY_SWATCHES.map(swatch)}</div>
                  </div>
                </AccCarousel>
              </div>
            </section>
          </div>
          <aside className="side">
            <div className="sidein">
              <div className="tools">
                <button type="button" className="circ" data-rail="hide" aria-label={b.rail.hide}>
                  <RailIcon dir="hide" />
                </button>
              </div>
            </div>
          </aside>
        </div>
      </div>
      <button type="button" className="btn" id="reopen" data-rail="show" aria-label={b.rail.show}>
        <RailIcon dir="show" />
      </button>
    </BrandRoot>
  )
}

const meta = {
  title: 'Rebuild/Brand assets/Widgets',
  render: () => <BrandWidgets />,
  parameters: { layout: 'fullscreen' },
  beforeEach: () => {
    const original = Object.getOwnPropertyDescriptor(navigator, 'clipboard')
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: async (text: string) => void (clipboard.text = text) },
    })
    return () => {
      if (original) Object.defineProperty(navigator, 'clipboard', original)
      else delete (navigator as { clipboard?: unknown }).clipboard
    }
  },
} satisfies Meta

export default meta
type Story = StoryObj<typeof meta>

/** The picker swaps the preview and both downloads together, and darkens the stage. */
export const LogoPicker_: Story = {
  name: 'Logo picker',
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const preview = canvas.getByAltText(b.logo.previewAlt) as HTMLImageElement
    const svg = () => canvas.getByRole('link', { name: 'SVG' }).getAttribute('href')
    const png = () => canvas.getByRole('link', { name: 'PNG' }).getAttribute('href')
    await expect(preview.getAttribute('src')).toBe('/marketing/brand-assets/orbs-logo-horizontal-color-light.svg')

    await userEvent.click(canvas.getByRole('button', { name: b.logo.stacked }))
    await userEvent.click(canvas.getByRole('button', { name: b.logo.dark }))
    await userEvent.click(canvas.getByRole('button', { name: b.logo.mono }))
    await expect(preview.getAttribute('src')).toBe('/marketing/brand-assets/orbs-logo-stacked-white.svg')
    await expect(svg()).toBe('/marketing/brand-assets/orbs-logo-stacked-white.svg')
    await expect(png()).toBe('/marketing/brand-assets/orbs-logo-stacked-white.png')
    await expect(preview.closest('.stage')).toHaveClass('dark')
    await expect(canvas.getByRole('button', { name: b.logo.mono })).toHaveAttribute('aria-pressed', 'true')
    await expect(preview.style.width).toBe('min(230px, 50%)')

    // Copy SVG copies the file's markup, not its address, fetched before the
    // click so the copy runs inside it (the clipboard fallback needs that).
    const fetchNow = window.fetch
    const fetched: string[] = []
    await new Promise((r) => setTimeout(r, 500))
    window.fetch = (input, init) => {
      fetched.push(String(input))
      return fetchNow(input, init)
    }
    await userEvent.click(canvas.getByRole('button', { name: b.logo.copySvg }))
    window.fetch = fetchNow
    await expect(fetched).toEqual([])
    await waitFor(() => expect(clipboard.text).toMatch(/^<\?xml|^<svg/))
    await waitFor(() => expect(canvas.getByRole('status')).toHaveTextContent(script.svgCopied))
  },
}

/** A swatch copies its hex and says so in the live region; "copied" shows on the swatch, then goes. */
export const SwatchCopies: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const cyan = canvas.getByRole('button', { name: b.colour.swatches.cyan.copy })
    await userEvent.click(cyan)
    await waitFor(() => expect(clipboard.text).toBe('#2CEDFC'))
    const status = canvas.getByRole('status')
    await waitFor(() => expect(status).toHaveTextContent('#2CEDFC copied'))
    await expect(status).toHaveClass('on')
    await expect(cyan).toHaveClass('copied')
    await waitFor(() => expect(cyan).not.toHaveClass('copied'), { timeout: 3000 })
    await waitFor(() => expect(status).not.toHaveClass('on'), { timeout: 3000 })
  },
}

/** Hiding the rail takes it out of the tab order and hands focus to the button that brings it back. */
export const RailHides: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const root = canvasElement.querySelector('.rb-bk')!
    await userEvent.click(canvas.getByRole('button', { name: b.rail.hide }))
    await expect(root).toHaveClass('railoff-on')
    await expect(root.querySelector('.side')).toHaveAttribute('inert')
    const reopen = canvas.getByRole('button', { name: b.rail.show })
    await waitFor(() => expect(document.activeElement).toBe(reopen))
    await userEvent.click(reopen)
    await expect(root).not.toHaveClass('railoff-on')
    await expect(root.querySelector('.side')).not.toHaveAttribute('inert')
  },
}

/**
 * The rings turn by CSS animation alone (nothing writes a transform per
 * frame), the sphere is drawn into a canvas, and everything pauses once the
 * orbit leaves the screen.
 */
export const OrbitRunsOnTheCompositor: Story = {
  play: async ({ canvasElement }) => {
    const sys = canvasElement.querySelector<HTMLElement>('.orbit-sys')!
    await waitFor(() => expect(sys.querySelector('canvas.core-orb')).not.toBeNull())
    const rings = [...sys.querySelectorAll<HTMLElement>('.rot')]
    await expect(rings).toHaveLength(3)
    const animated = sys.getAnimations({ subtree: true }).filter((a) => a instanceof CSSAnimation)
    // Three rings and their nine nodes, two dots and their counter-turns, and the glow ring.
    await expect(animated.length).toBe(3 + 9 + 2 + 2 + 1)
    const style = rings[0].getAttribute('style') ?? ''
    await expect(style).not.toMatch(/transform/)
    await expect(sys).not.toHaveClass('is-off')

    // Off screen: paused.
    sys.style.marginTop = '300vh'
    await waitFor(() => expect(sys).toHaveClass('is-off'))
    await expect(getComputedStyle(rings[0]).animationPlayState).toBe('paused')
    sys.style.marginTop = ''
    await waitFor(() => expect(sys).not.toHaveClass('is-off'))
  },
}

/** The scroller's arrow sits beside the first heading and moves on to the secondary colours. */
export const ColourScroller: Story = {
  parameters: {
    viewport: { options: { phone390: { name: 'Phone 390', styles: { width: '390px', height: '844px' } } } },
  },
  globals: { viewport: { value: 'phone390' } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const acc = canvasElement.querySelector<HTMLElement>('.acc')!
    const next = canvas.getByRole('button', { name: b.colour.secondary })
    await waitFor(() => expect(acc.scrollWidth).toBeGreaterThan(acc.clientWidth))
    // A labelled control, not a bare arrow (feedback 14 Dec).
    await expect(next.getBoundingClientRect().height).toBeGreaterThanOrEqual(44)
    await expect(next).not.toHaveClass('end')
    await expect(next.inert).toBe(false)
    next.focus()
    await userEvent.keyboard('{Enter}')
    await waitFor(() => expect(next).toHaveClass('end'))
    // Faded, it leaves the tab order and hands focus to the colours it scrolled to.
    await expect(next.inert).toBe(true)
    await waitFor(() =>
      expect(document.activeElement).toBe(canvas.getByRole('button', { name: b.colour.swatches.lilac.copy }))
    )
  },
}
