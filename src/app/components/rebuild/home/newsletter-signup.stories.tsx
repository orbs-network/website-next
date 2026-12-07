import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { expect, userEvent, waitFor, within } from 'storybook/test'
import { NewsletterSignup, type NewsletterCopy } from './newsletter-signup'
import './home.css'

const t = (text: string) => ({ text })

const COPY: NewsletterCopy = {
  title: 'Orbs in your inbox',
  description: (
    <>
      Product launches and partner news. <span className="nowrap">No spam.</span>
    </>
  ),
  emailLabel: t('Email address'),
  subscribe: t('Subscribe'),
  sending: t('Signing up…'),
  pending: t('PENDING: check your inbox'),
  confirmed: t('Subscribed. Watch your inbox for the next launch.'),
  failed: t('That did not go through. Please try again.'),
  confirmFailed: t('CONFIRM FAILED: try again'),
  emailRequired: t('Enter your email address.'),
  emailInvalid: t('Enter a valid email address.'),
}

/** Bodies the form posted to `/api/subscribe/` in the current story. */
const posted: Record<string, unknown>[] = []

/** Answers `/api/subscribe/` with `reply` for one story, recording each body, then restores `fetch`. */
function mockSubscribe(reply: () => Promise<Response>) {
  return () => {
    posted.length = 0
    const original = window.fetch
    window.fetch = async (input, init) => {
      if (String(input).endsWith('/api/subscribe/')) {
        posted.push(JSON.parse(String(init?.body)))
        return reply()
      }
      return original(input, init)
    }
    return () => {
      window.fetch = original
    }
  }
}

/** Lands the story as the confirm route would: `?newsletter=<outcome>`. Restores the URL after. */
function arriveWith(outcome: string) {
  return () => {
    const before = window.location.href
    const url = new URL(before)
    url.searchParams.set('newsletter', outcome)
    window.history.replaceState(window.history.state, '', url)
    return () => window.history.replaceState(window.history.state, '', before)
  }
}

const meta = {
  title: 'Rebuild/Home/NewsletterSignup',
  component: NewsletterSignup,
  args: { copy: COPY, locale: 'en' },
  decorators: [
    (Story) => (
      <div className="rb rb-home">
        <section className="section closing" style={{ padding: 32 }}>
          <div className="rb-wrap">
            <Story />
          </div>
        </section>
      </div>
    ),
  ],
} satisfies Meta<typeof NewsletterSignup>

export default meta
type Story = StoryObj<typeof meta>

const ok = (status = 200) => Promise.resolve(Response.json({ ok: status === 200 }, { status }))

/** Idle: a labelled field, described by the title and blurb, and nothing announced. */
export const Idle: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.getByRole('textbox', { name: 'Email address' })).toHaveAttribute('autocomplete', 'email')
    await expect(canvas.getByRole('form')).toHaveAccessibleName('Orbs in your inbox')
    await expect(canvas.getByRole('form')).toHaveAccessibleDescription('Product launches and partner news. No spam.')
    await expect(canvasElement.querySelector('.nl-err')).toBeEmptyDOMElement()
    await expect(canvasElement.querySelector('.nl-ok')).toHaveAttribute('hidden')
    await expect(canvasElement.querySelector('#newsletter')).not.toBeNull()
  },
}

/** The honeypot is out of the accessibility tree and the tab order: Tab goes field, button, out. */
export const HoneypotIsInvisible: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const trap = canvasElement.querySelector<HTMLInputElement>('input[name="company"]')!
    await expect(trap.tabIndex).toBe(-1)
    await expect(trap.closest('[aria-hidden="true"]')).not.toBeNull()
    // Only the real field is a textbox to assistive tech.
    await expect(canvas.getAllByRole('textbox')).toHaveLength(1)

    await userEvent.tab()
    await expect(canvas.getByRole('textbox', { name: 'Email address' })).toHaveFocus()
    await userEvent.tab()
    await expect(canvas.getByRole('button', { name: 'Subscribe' })).toHaveFocus()
    await userEvent.tab()
    await expect(trap).not.toHaveFocus()
  },
}

/** Validation in the browser, with the same rules as the route: nothing is posted. */
export const Validation: Story = {
  beforeEach: mockSubscribe(() => ok()),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const input = canvas.getByRole('textbox', { name: 'Email address' })

    await userEvent.click(canvas.getByRole('button', { name: 'Subscribe' }))
    await expect(canvasElement.querySelector('.nl-err')).toHaveTextContent('Enter your email address.')
    await expect(input).toHaveAttribute('aria-invalid', 'true')
    await expect(input).toHaveFocus()
    await expect(input).toHaveAccessibleDescription('Enter your email address.')

    await userEvent.type(input, 'not-an-address{Enter}')
    await expect(canvasElement.querySelector('.nl-err')).toHaveTextContent('Enter a valid email address.')

    // Typing again clears the error.
    await userEvent.type(input, 'x')
    await expect(input).not.toHaveAttribute('aria-invalid')
    await expect(canvasElement.querySelector('.nl-err')).toBeEmptyDOMElement()
    await expect(posted).toEqual([])
  },
}

/** Sending, then the link is on its way: the message takes focus and is a status. */
export const SendingThenSuccess: Story = {
  beforeEach: mockSubscribe(
    () => new Promise((resolve) => setTimeout(() => resolve(Response.json({ ok: true })), 400))
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await userEvent.type(canvas.getByRole('textbox', { name: 'Email address' }), ' ada@example.com ')
    await userEvent.click(canvas.getByRole('button', { name: 'Subscribe' }))

    const button = canvas.getByRole('button', { name: 'Signing up…' })
    await expect(button).toHaveAttribute('aria-disabled', 'true')
    // A second press while sending posts nothing more.
    await userEvent.click(button)

    const status = await canvas.findByRole('status')
    await waitFor(() => expect(status).toHaveTextContent('PENDING: check your inbox'))
    await expect(status).toHaveFocus()
    await expect(canvas.queryByRole('textbox')).toBeNull()
    await expect(posted).toEqual([{ email: 'ada@example.com', locale: 'en', company: '' }])
  },
}

/** The route refused (502, 500): the reader is told, and the address stays for a retry. */
export const RouteError: Story = {
  beforeEach: mockSubscribe(() => ok(502)),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const input = canvas.getByRole('textbox', { name: 'Email address' })
    await userEvent.type(input, 'ada@example.com{Enter}')

    await waitFor(() =>
      expect(canvasElement.querySelector('.nl-err')).toHaveTextContent('That did not go through. Please try again.')
    )
    await expect(canvasElement.querySelector('.nl-err')).toHaveAttribute('aria-live', 'polite')
    await expect(input).toHaveValue('ada@example.com')
    await expect(input).not.toHaveAttribute('aria-invalid')
    await expect(canvasElement.querySelector('.nl-ok')).toHaveAttribute('hidden')
  },
}

/** A filled honeypot is posted for the route to drop; its success-looking answer reads as success. */
export const HoneypotFilled: Story = {
  beforeEach: mockSubscribe(() => ok()),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const trap = canvasElement.querySelector<HTMLInputElement>('input[name="company"]')!
    trap.value = 'Acme Bots'
    await userEvent.type(canvas.getByRole('textbox', { name: 'Email address' }), 'bot@example.com{Enter}')

    await waitFor(() => expect(canvas.getByRole('status')).toHaveTextContent('PENDING: check your inbox'))
    await expect(posted).toEqual([{ email: 'bot@example.com', locale: 'en', company: 'Acme Bots' }])
  },
}

/** Back from the email link: subscribed, focused, and the parameter is gone from the address bar. */
export const ArrivedConfirmed: Story = {
  beforeEach: arriveWith('confirmed'),
  play: async ({ canvasElement }) => {
    const status = await within(canvasElement).findByRole('status')
    await waitFor(() => expect(status).toHaveTextContent('Subscribed. Watch your inbox for the next launch.'))
    await expect(status).toHaveFocus()
    await expect(new URL(window.location.href).searchParams.has('newsletter')).toBe(false)
  },
}

/** Back from an expired or refused link: told so, with the form there to try again. */
export const ArrivedFailed: Story = {
  beforeEach: arriveWith('expired'),
  play: async ({ canvasElement }) => {
    await waitFor(() => expect(canvasElement.querySelector('.nl-err')).toHaveTextContent('CONFIRM FAILED: try again'))
    await expect(within(canvasElement).getByRole('textbox', { name: 'Email address' })).toBeVisible()
    await expect(new URL(window.location.href).searchParams.has('newsletter')).toBe(false)
  },
}

/** Anything else in the parameter is ignored. */
export const ArrivedWithJunk: Story = {
  beforeEach: arriveWith('<script>'),
  play: async ({ canvasElement }) => {
    await new Promise((r) => setTimeout(r, 100))
    await expect(canvasElement.querySelector('.nl-err')).toBeEmptyDOMElement()
    await expect(canvasElement.querySelector('.nl-ok')).toHaveAttribute('hidden')
  },
}
