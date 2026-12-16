import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { expect, userEvent, within } from 'storybook/test'
import { ContactForm, type ContactFormLabels } from './contact-form'

const meta = {
  title: 'Marketing/ContactForm',
  component: ContactForm,
  parameters: { layout: 'padded' },
} satisfies Meta<typeof ContactForm>

export default meta
type Story = StoryObj<typeof meta>

/** The English catalog copy, so the assertions read like the page does. */
const LABELS: ContactFormLabels = {
  firstName: 'First Name',
  firstNamePlaceholder: 'First name',
  lastName: 'Last Name',
  lastNamePlaceholder: 'Last name',
  email: 'Email',
  emailPlaceholder: 'Email',
  social: 'Social handle or other contact (optional)',
  socialPlaceholder: 'Telegram, X or LinkedIn',
  contactType: 'Who are you? (optional)',
  contactTypePlaceholder: 'Select an option',
  contactTypes: { venue: 'Venue', institution: 'Institution', developer: 'Developer' },
  message: 'Message',
  messagePlaceholder: 'Something you want to tell us? Or maybe to ask?',
  submit: 'Submit',
  submitting: 'Sending…',
  required: 'Please fill the field',
  invalidEmail: 'Please insert valid email',
  invalidContactType: 'Please select a valid option',
  failed: 'Something went wrong and your message was not sent.',
  successTitle: 'Thank you for reaching out!',
  successBody: 'We will contact you soon.',
}

const args = { labels: LABELS, locale: 'en' } as const

export const Default: Story = { args }

/**
 * Every field keeps a visible label once it has a value (design QA, 16 Dec
 * 2026). The social field's name used to live only in its placeholder, so it
 * vanished as the reader typed.
 */
export const LabelsStayVisibleWhileTyping: Story = {
  args,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const social = canvas.getByLabelText(LABELS.social)

    await userEvent.type(social, '@ada on Telegram')

    for (const name of [LABELS.firstName, LABELS.lastName, LABELS.email, LABELS.social, LABELS.contactType]) {
      const label = canvas.getByText(name, { selector: 'label' })
      await expect(label).toBeVisible()
      await expect(canvas.getByLabelText(name)).not.toHaveAttribute('aria-label')
    }
    await expect(canvas.getByText(LABELS.message, { selector: 'label' })).toBeVisible()
  },
}

export const SelectedCategoryTravelsWithTheEnquiry: Story = {
  args,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const select = canvas.getByRole('combobox', { name: LABELS.contactType })
    await expect(
      within(select)
        .getAllByRole('option')
        .map((option) => option.textContent)
    ).toEqual([LABELS.contactTypePlaceholder, 'Venue', 'Institution', 'Developer'])
    await userEvent.selectOptions(select, 'developer')
    await userEvent.type(canvas.getByLabelText(LABELS.firstName), 'Ada')
    await userEvent.type(canvas.getByLabelText(LABELS.lastName), 'Lovelace')
    await userEvent.type(canvas.getByLabelText(LABELS.email), 'ada@example.com')
    await userEvent.type(canvas.getByLabelText(LABELS.message), 'Please help with an integration.')

    let payload: unknown
    const originalFetch = window.fetch
    window.fetch = async (input, init) => {
      if (input !== '/api/contact/') return originalFetch(input, init)
      payload = JSON.parse(String(init?.body))
      // Intercept the request completely. A failed send also lets us check that
      // the selection remains available for retry without sending real email.
      return Response.json({ ok: false }, { status: 502 })
    }
    try {
      await userEvent.click(canvas.getByRole('button', { name: LABELS.submit }))
      await expect(await canvas.findByRole('alert')).toBeInTheDocument()
      await expect(payload).toMatchObject({ contactType: 'developer', email: 'ada@example.com' })
      await expect(select).toHaveValue('developer')
      await expect(select).toBeEnabled()
    } finally {
      window.fetch = originalFetch
    }
  },
}

/**
 * Four errors: the social contact and category are optional and must not be reported as missing.
 */
export const EmptySubmitReportsEveryMissingField: Story = {
  args,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)

    await userEvent.click(canvas.getByRole('button', { name: 'Submit' }))

    await expect(await canvas.findAllByText(LABELS.required)).toHaveLength(4)
  },
}

/**
 * The social contact replaced the phone number: free text, capped at 80 by the
 * input itself, and sent with the enquiry under its own name.
 */
export const SocialContactTravelsWithTheEnquiry: Story = {
  args,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const social = canvas.getByLabelText(LABELS.social)

    await expect(social).toHaveAttribute('type', 'text')
    await expect(social).toHaveAttribute('maxlength', '80')
    await expect(social).toHaveAttribute('placeholder', LABELS.socialPlaceholder)
    await expect(canvasElement.querySelector('input[type="tel"], [name="phone"]')).toBeNull()

    await userEvent.type(canvas.getByLabelText(LABELS.firstName), 'Ada')
    await userEvent.type(canvas.getByLabelText(LABELS.lastName), 'Lovelace')
    await userEvent.type(canvas.getByLabelText(LABELS.email), 'ada@example.com')
    await userEvent.type(social, '@ada on Telegram')
    await userEvent.type(canvas.getByLabelText(LABELS.message), 'Please help with an integration.')

    let payload: unknown
    const originalFetch = window.fetch
    window.fetch = async (input, init) => {
      if (input !== '/api/contact/') return originalFetch(input, init)
      payload = JSON.parse(String(init?.body))
      return Response.json({ ok: false }, { status: 502 })
    }
    try {
      await userEvent.click(canvas.getByRole('button', { name: LABELS.submit }))
      await expect(await canvas.findByRole('alert')).toBeInTheDocument()
      await expect(payload).toMatchObject({ social: '@ada on Telegram' })
      await expect(payload).not.toHaveProperty('phone')
    } finally {
      window.fetch = originalFetch
    }
  },
}

/** A malformed address gets its own message, not "please fill the field". */
export const MalformedAddressGetsItsOwnMessage: Story = {
  args,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)

    await userEvent.type(canvas.getByLabelText(LABELS.email), 'nope')
    await userEvent.click(canvas.getByRole('button', { name: 'Submit' }))

    await expect(await canvas.findByText(LABELS.invalidEmail)).toBeInTheDocument()
  },
}

/**
 * Correcting a field clears its message straight away, and does not raise a new
 * one somewhere else while the reader is still mid-sentence.
 */
export const CorrectingAFieldClearsOnlyItsOwnError: Story = {
  args,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)

    await userEvent.click(canvas.getByRole('button', { name: 'Submit' }))
    await expect(await canvas.findAllByText(LABELS.required)).toHaveLength(4)

    await userEvent.type(canvas.getByLabelText(LABELS.firstName), 'Ada')

    await expect(await canvas.findAllByText(LABELS.required)).toHaveLength(3)
  },
}

/**
 * The regression this component is shaped around.
 *
 * Browser autofill and password managers can set an input's value WITHOUT
 * dispatching an input event — as can a fill applied to the prerendered markup
 * before React hydrates. Controlled inputs miss it entirely: the fields look
 * full, component state is empty, and the form refuses to send an enquiry the
 * reader can see in front of them.
 *
 * So the values are read from the form at submit rather than held in state, and
 * this sets them the way autofill does to prove it. Passing means validation
 * accepted them: no field errors, and the form moved on to the request — which
 * fails here, because a story has no route handler behind it. That failure IS
 * the assertion.
 */
export const AcceptsValuesSetWithoutAnInputEvent: Story = {
  args,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)

    for (const [name, value] of [
      ['firstName', 'Ada'],
      ['lastName', 'Lovelace'],
      ['email', 'ada@example.com'],
      ['message', 'Filled without an input event.'],
    ] as const) {
      const control = canvasElement.querySelector<HTMLInputElement | HTMLTextAreaElement>(`[name="${name}"]`)
      await expect(control).toBeTruthy()
      control!.value = value
    }

    await userEvent.click(canvas.getByRole('button', { name: 'Submit' }))

    await expect(await canvas.findByRole('alert')).toBeInTheDocument()
    await expect(canvas.queryByText(LABELS.required)).toBeNull()
    await expect(canvas.queryByText(LABELS.invalidEmail)).toBeNull()
  },
}

/**
 * The honeypot must not be reachable by keyboard or announced to a screen
 * reader. One that catches those readers is worse than not having one.
 */
export const HoneypotIsHiddenFromEveryone: Story = {
  args,
  play: async ({ canvasElement }) => {
    const honeypot = canvasElement.querySelector<HTMLInputElement>('input[name="company"]')

    await expect(honeypot).toBeTruthy()
    await expect(honeypot!.tabIndex).toBe(-1)
    await expect(honeypot!.closest('[aria-hidden="true"]')).toBeTruthy()
  },
}
