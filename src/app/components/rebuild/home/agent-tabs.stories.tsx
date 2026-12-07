import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { expect, userEvent, waitFor, within } from 'storybook/test'
import { CopyButton, type CopyLabels } from '../copy-button'
import { AgentTabs } from './agent-tabs'
import './home.css'

const LABELS: CopyLabels = {
  copy: 'Copy',
  label: 'Copy snippet',
  copied: 'Copied',
  failed: 'Press Ctrl+C',
  announceCopied: 'Copied to clipboard',
  announceFailed: 'Copy not available',
}

const panel = (name: string, snippet: string) => (
  <>
    <div className="ag-file">
      <span>{name}</span>
      <em>Example</em>
      <CopyButton text={snippet} labels={LABELS} />
    </div>
    <pre className="ag-setup">{snippet}</pre>
  </>
)

/** Replaces the async clipboard for one story, recording what was written, then restores it. */
function stubClipboard(write: (text: string) => Promise<void>) {
  return () => {
    const original = Object.getOwnPropertyDescriptor(Navigator.prototype, 'clipboard')
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: write } })
    return () => {
      delete (navigator as { clipboard?: unknown }).clipboard
      if (original) Object.defineProperty(Navigator.prototype, 'clipboard', original)
    }
  }
}

const written: string[] = []

const meta = {
  title: 'Rebuild/Home/AgentTabs',
  component: AgentTabs,
  args: {
    label: 'Coding agent',
    locale: 'en',
    tabs: [
      { id: 'claude', label: 'Claude Code', panel: panel('CLAUDE.md', 'Read the docs first.') },
      { id: 'codex', label: 'Codex', panel: panel('AGENTS.md', 'Start from llms.txt.') },
      { id: 'cursor', label: 'Cursor', panel: panel('orbs.mdc', 'alwaysApply: false') },
      { id: 'any', label: 'Any agent', panel: panel('prompt', 'curl llms.txt') },
    ],
  },
  decorators: [
    (Story) => (
      <div className="rb rb-home" style={{ maxWidth: 620, padding: 24 }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof AgentTabs>

export default meta
type Story = StoryObj<typeof meta>

const selectedTab = (root: HTMLElement) =>
  within(root)
    .getAllByRole('tab')
    .find((t) => t.getAttribute('aria-selected') === 'true')

/** WAI-ARIA tabs: one tab stop, arrows move and wrap, Home and End jump, the panel follows. */
export const KeyboardNavigation: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const tabs = canvas.getAllByRole('tab')
    await expect(canvas.getByRole('tablist')).toHaveAccessibleName('Coding agent')

    // Roving tabindex: only the selected tab is reachable with Tab.
    await expect(tabs.map((t) => t.tabIndex)).toEqual([0, -1, -1, -1])
    await expect(canvas.getByRole('tabpanel')).toHaveAccessibleName('Claude Code')

    await userEvent.tab()
    await expect(tabs[0]).toHaveFocus()

    await userEvent.keyboard('{ArrowRight}')
    await expect(tabs[1]).toHaveFocus()
    await expect(selectedTab(canvasElement)).toBe(tabs[1])
    await expect(tabs.map((t) => t.tabIndex)).toEqual([-1, 0, -1, -1])
    await expect(canvas.getByRole('tabpanel')).toHaveAccessibleName('Codex')
    await expect(canvas.getByRole('tabpanel')).toHaveTextContent('Start from llms.txt.')

    await userEvent.keyboard('{End}')
    await expect(tabs[3]).toHaveFocus()
    await expect(canvas.getByRole('tabpanel')).toHaveAccessibleName('Any agent')

    // Wraps both ways.
    await userEvent.keyboard('{ArrowRight}')
    await expect(tabs[0]).toHaveFocus()
    await userEvent.keyboard('{ArrowLeft}')
    await expect(tabs[3]).toHaveFocus()

    await userEvent.keyboard('{Home}')
    await expect(tabs[0]).toHaveFocus()
    await expect(selectedTab(canvasElement)).toBe(tabs[0])

    // Exactly one panel is visible, and it is the one the selected tab controls.
    const panels = canvasElement.querySelectorAll('[role="tabpanel"]')
    await expect(panels).toHaveLength(4)
    await expect([...panels].filter((p) => !p.hasAttribute('hidden'))).toHaveLength(1)
    await expect(tabs[0]).toHaveAttribute('aria-controls', panels[0].id)

    // Tab leaves the list for the panel's own controls, not the next tab.
    await userEvent.tab()
    await expect(canvas.getByRole('button', { name: 'Copy snippet' })).toHaveFocus()
  },
}

/** Clicking a tab selects it, as in the reference. */
export const ClickSelects: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await userEvent.click(canvas.getByRole('tab', { name: 'Cursor' }))
    await expect(selectedTab(canvasElement)).toHaveTextContent('Cursor')
    await expect(canvas.getByRole('tabpanel')).toHaveTextContent('alwaysApply: false')
  },
}

/** A copy writes the snippet, says so on the button, and announces it politely; then it resets. */
export const CopyButtonCopies: Story = {
  beforeEach: () => {
    written.length = 0
    return stubClipboard(async (text) => {
      written.push(text)
    })()
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const button = canvas.getByRole('button', { name: 'Copy snippet' })
    const live = canvasElement.querySelector('[role="tabpanel"]:not([hidden]) [aria-live="polite"]')!
    await expect(live).toBeEmptyDOMElement()

    await userEvent.click(button)
    await waitFor(() => expect(button).toHaveTextContent('Copied'))
    await expect(written).toEqual(['Read the docs first.'])
    await expect(live).toHaveTextContent('Copied to clipboard')
    await expect(button).toHaveClass('done')
    // The name stays put; the live region carries the news.
    await expect(button).toHaveAccessibleName('Copy snippet')

    await waitFor(() => expect(button).toHaveTextContent('Copy'), { timeout: 3000 })
    await expect(live).toBeEmptyDOMElement()
  },
}

/** A refused clipboard falls back to the old copy command; when that fails too, the reader is told. */
export const CopyButtonRefused: Story = {
  beforeEach: () => {
    const restoreClipboard = stubClipboard(() => Promise.reject(new Error('denied')))()
    const original = document.execCommand
    document.execCommand = () => false
    return () => {
      restoreClipboard()
      document.execCommand = original
    }
  },
  play: async ({ canvasElement }) => {
    const button = within(canvasElement).getByRole('button', { name: 'Copy snippet' })
    await userEvent.click(button)
    await waitFor(() => expect(button).toHaveTextContent('Press Ctrl+C'))
    await expect(button).not.toHaveClass('done')
    // The fallback's temporary textarea took focus; it is handed back.
    await expect(button).toHaveFocus()
    await expect(canvasElement.querySelector('[role="tabpanel"]:not([hidden]) [aria-live="polite"]')).toHaveTextContent(
      'Copy not available'
    )
  },
}
