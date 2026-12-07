import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { expect, userEvent, waitFor, within } from 'storybook/test'
import en from '@/i18n/messages/rebuild/en.json'
import { CodeTabs } from './code-tabs'
import { CODE_SAMPLES, sampleText } from './dperps-model'
import './dperps.css'

/** Replaces the async clipboard for one story, recording what was written, then restores it. */
function stubClipboard(write: (text: string) => Promise<void>) {
  const original = Object.getOwnPropertyDescriptor(Navigator.prototype, 'clipboard')
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: write } })
  return () => {
    delete (navigator as { clipboard?: unknown }).clipboard
    if (original) Object.defineProperty(Navigator.prototype, 'clipboard', original)
  }
}

const written: string[] = []

const meta = {
  title: 'Rebuild/dPERPS/CodeTabs',
  component: CodeTabs,
  args: {
    labelledBy: 'api-heading',
    copyLabels: {
      copy: en.dperps.api.copy,
      copied: en.common.script.copied,
      failed: en.common.script.pressCtrlC,
      announceCopied: en.common.script.copiedToClipboard,
      announceFailed: en.common.script.copyNotAvailable,
    },
    foot: (
      <>
        <span>{en.dperps.api.illustrative}</span>
        <a className="x-link" href="#docs">
          {en.dperps.api.docs}
        </a>
      </>
    ),
  },
  decorators: [
    (Story) => (
      <div className="rb rb-dperps">
        <section className="section">
          <div className="rb-wrap steps-wrap">
            <h2 id="api-heading">{en.dperps.api.title}</h2>
            <Story />
          </div>
        </section>
      </div>
    ),
  ],
} satisfies Meta<typeof CodeTabs>

export default meta
type Story = StoryObj<typeof meta>

/** WAI-ARIA tabs: one tab stop, arrows move and wrap, the panel follows; the copy button is outside the list. */
export const KeyboardNavigation: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const list = canvas.getByRole('tablist')
    const tabs = canvas.getAllByRole('tab')
    await expect(list).toHaveAccessibleName(en.dperps.api.title)
    await expect(tabs.map((t) => t.textContent)).toEqual(['REST', 'WebSocket'])
    // Only tabs in the tab list.
    await expect(within(list).queryByRole('button')).toBeNull()
    await expect(tabs.map((t) => t.tabIndex)).toEqual([0, -1])
    await expect(canvas.getByRole('tabpanel')).toHaveAccessibleName('REST')

    await userEvent.tab()
    await expect(tabs[0]).toHaveFocus()
    await userEvent.keyboard('{ArrowRight}')
    await expect(tabs[1]).toHaveFocus()
    await expect(tabs[1]).toHaveAttribute('aria-selected', 'true')
    await expect(canvas.getByRole('tabpanel')).toHaveAccessibleName('WebSocket')
    await expect(canvas.getByRole('tabpanel')).toHaveTextContent('subscribe  positions', { normalizeWhitespace: false })

    await userEvent.keyboard('{ArrowRight}')
    await expect(tabs[0]).toHaveFocus()
    await userEvent.keyboard('{End}')
    await expect(tabs[1]).toHaveFocus()
    await userEvent.keyboard('{Home}')
    await expect(tabs[0]).toHaveFocus()

    const panels = canvasElement.querySelectorAll('[role="tabpanel"]')
    await expect([...panels].filter((p) => !p.hasAttribute('hidden'))).toHaveLength(1)

    // Tab leaves the list for the copy button, then the scrolling sample itself.
    await userEvent.tab()
    await expect(canvas.getByRole('button', { name: en.dperps.api.copy })).toHaveFocus()
    await userEvent.tab()
    await expect(canvas.getByRole('tabpanel')).toHaveFocus()
  },
}

/** The button copies the sample that is showing, as plain text, and says so; then it resets. */
export const CopiesTheShownSample: Story = {
  beforeEach: () => {
    written.length = 0
    return stubClipboard(async (text) => {
      written.push(text)
    })
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const button = canvas.getByRole('button', { name: en.dperps.api.copy })
    const live = canvasElement.querySelector('[aria-live="polite"]')!

    await userEvent.click(button)
    await waitFor(() => expect(button).toHaveTextContent(en.common.script.copied))
    await expect(live).toHaveTextContent(en.common.script.copiedToClipboard)
    await expect(button).toHaveClass('done')

    await userEvent.click(canvas.getByRole('tab', { name: 'WebSocket' }))
    await userEvent.click(button)
    await waitFor(() => expect(written).toHaveLength(2))
    await expect(written).toEqual([sampleText(CODE_SAMPLES.rest), sampleText(CODE_SAMPLES.ws)])
    await expect(written[1]).toMatch(/^# Illustrative example\n/)

    await waitFor(() => expect(button).toHaveTextContent(en.dperps.api.copy), { timeout: 3000 })
    await expect(live).toBeEmptyDOMElement()
  },
}

/** A refused clipboard with no fallback: the reader is told to copy by hand. */
export const CopyRefused: Story = {
  beforeEach: () => {
    const restore = stubClipboard(() => Promise.reject(new Error('denied')))
    const original = document.execCommand
    document.execCommand = () => false
    return () => {
      restore()
      document.execCommand = original
    }
  },
  play: async ({ canvasElement }) => {
    const button = within(canvasElement).getByRole('button', { name: en.dperps.api.copy })
    await userEvent.click(button)
    await waitFor(() => expect(button).toHaveTextContent(en.common.script.pressCtrlC))
    await expect(button).toHaveFocus()
    await expect(canvasElement.querySelector('[aria-live="polite"]')).toHaveTextContent(
      en.common.script.copyNotAvailable
    )
  },
}
