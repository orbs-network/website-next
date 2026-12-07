import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { expect, waitFor } from 'storybook/test'
import { FooterStatus } from './footer-status'

/** Answers `/api/network-status/` with `reply` for the story, then restores `fetch`. */
function mockStatus(reply: () => Promise<Response>) {
  return () => {
    const original = window.fetch
    window.fetch = async (input) => {
      if (String(input).endsWith('/api/network-status/')) return reply()
      return original(input)
    }
    return () => {
      window.fetch = original
    }
  }
}

const json = (body: unknown, status = 200) => Promise.resolve(new Response(JSON.stringify(body), { status }))

const meta = {
  title: 'Rebuild/FooterStatus',
  component: FooterStatus,
  args: { href: 'https://status.orbs.network/', label: 'Network status: Live' },
  decorators: [
    (Story) => (
      <footer className="rb rb-footer">
        <ul className="rb-ft-legal">
          <Story />
          <li>
            <a href="#terms">Terms of Use</a>
          </li>
        </ul>
      </footer>
    ),
  ],
} satisfies Meta<typeof FooterStatus>

export default meta
type Story = StoryObj<typeof meta>

/** SPEC RB-04: the dot is wired to `/api/network-status/`; "Live" only when the network says so. */
export const LiveWhenTheNetworkIsGood: Story = {
  beforeEach: mockStatus(() => json({ status: 'good' })),
  play: async ({ canvasElement }) => {
    const link = await waitFor(() => {
      const a = canvasElement.querySelector<HTMLAnchorElement>('a.rb-ft-status')
      if (!a) throw new Error('no status line yet')
      return a
    })
    await expect(link).toHaveTextContent('Network status: Live')
    await expect(link).toHaveAttribute('href', 'https://status.orbs.network/')
    await expect(link).toHaveAttribute('target', '_blank')
    await expect(link).toHaveAttribute('rel', 'noopener')
    // The dot is decoration; the words carry the state.
    await expect(link.querySelector('i')).toHaveAttribute('aria-hidden', 'true')
  },
}

/** The copy has no words for a degraded network, so the line is left out rather than coloured. */
export const AbsentWhenDegraded: Story = {
  beforeEach: mockStatus(() => json({ status: 'degraded' })),
  play: async ({ canvasElement }) => {
    await new Promise((r) => setTimeout(r, 100))
    await expect(canvasElement.querySelector('a.rb-ft-status')).toBeNull()
    await expect(canvasElement.querySelectorAll('li')).toHaveLength(1)
  },
}

/** No reading (the route answered 503, or the reader is offline): nothing is claimed. */
export const AbsentWithoutAReading: Story = {
  beforeEach: mockStatus(() => json({ error: 'unavailable' }, 503)),
  play: async ({ canvasElement }) => {
    await new Promise((r) => setTimeout(r, 100))
    await expect(canvasElement.querySelector('a.rb-ft-status')).toBeNull()
  },
}
