import { DEFAULT_LOCALE, isLocale, type Locale } from '@/i18n/locales'

/**
 * Validation for the contact form.
 *
 * Shared by `/api/contact` and the form component on purpose. A form that
 * disagrees with its handler about what counts as valid produces the worst
 * possible failure mode — the browser says the address is fine, the server
 * silently discards it, and the reader is told their message was sent. One
 * module means the two cannot drift.
 *
 * Hand-rolled rather than reaching for a schema library. A few fields with
 * obvious rules do not justify a runtime dependency on the one code path in
 * this app that accepts input from the public internet, and this way the rules
 * also ship to the browser without dragging a validator bundle with them.
 */

/**
 * Length caps, so a submission cannot be used to post a novel through the form.
 *
 * Also set as `maxLength` on the inputs, which is what makes `tooLong`
 * unreachable from the UI — it only fires for a request that did not come from
 * our form, and those get no explanatory message.
 */
export const CONTACT_LIMITS = {
  name: 100,
  email: 254, // RFC 5321 maximum for a forward path
  social: 80,
  message: 5000,
} as const

export const CONTACT_TYPES = ['venue', 'institution', 'developer'] as const
export type ContactType = (typeof CONTACT_TYPES)[number]

export type ContactField = 'firstName' | 'lastName' | 'email' | 'social' | 'contactType' | 'message'

/** Why a field was rejected. Maps to a catalog string in the form. */
export type ContactFieldError = 'required' | 'invalid' | 'tooLong'

export type ContactErrors = Partial<Record<ContactField, ContactFieldError>>

export type ContactMessage = {
  firstName: string
  lastName: string
  email: string
  /**
   * Optional: a social handle or any other way to reach the sender (Telegram, X,
   * LinkedIn). Free text, always a single line. See `singleLine`.
   */
  social: string
  /** Optional so general enquiries and forms loaded before this field still work. */
  contactType?: ContactType
  message: string
  /** Which locale the form was submitted from, so the team can reply in kind. */
  locale: Locale
}

export type ContactValidation = { ok: true; message: ContactMessage } | { ok: false; errors: ContactErrors }

/**
 * Deliberately permissive: one `@`, something either side, a dot in the domain,
 * no whitespace.
 *
 * Stricter patterns reject valid addresses — plus-addressing, new TLDs, quoted
 * local parts — and the only thing that actually proves an address works is
 * sending to it. This filters typos and obvious junk; it is not an oracle.
 */
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/**
 * Control characters and Unicode line and paragraph separators.
 *
 * The social field has no shape to check: a handle, a profile URL and "ask for
 * Dana on Telegram" are all fair answers. What it must never do is break a line,
 * because `formatEnquiry` gives it a line of its own in the forwarded email, and
 * a value carrying a newline could append lines that look like the form wrote
 * them ("Email: someone-else@..."). An `<input>` cannot hold a newline, so only
 * a request that did not come from the form can send one.
 */
const LINE_BREAKING = /[\p{Cc}\u2028\u2029]+/gu

function text(value: unknown): string {
  return typeof value === 'string' ? value.trim() : ''
}

/** `text`, with anything that could break the line replaced by a space. */
function singleLine(value: unknown): string {
  return text(typeof value === 'string' ? value.replace(LINE_BREAKING, ' ') : value)
}

function checkRequired(value: string, limit: number): ContactFieldError | undefined {
  if (value === '') return 'required'
  if (value.length > limit) return 'tooLong'
  return undefined
}

export function validateContactMessage(body: unknown): ContactValidation {
  if (typeof body !== 'object' || body === null) {
    return { ok: false, errors: { message: 'required' } }
  }

  const raw = body as Record<string, unknown>

  const firstName = text(raw.firstName)
  const lastName = text(raw.lastName)
  const email = text(raw.email)
  const social = singleLine(raw.social)
  const contactType = CONTACT_TYPES.find((type) => type === text(raw.contactType))
  const message = text(raw.message)

  const errors: ContactErrors = {}

  if (
    raw.contactType !== undefined &&
    (typeof raw.contactType !== 'string' || (raw.contactType.trim() !== '' && !contactType))
  ) {
    errors.contactType = 'invalid'
  }

  const firstNameError = checkRequired(firstName, CONTACT_LIMITS.name)
  if (firstNameError) errors.firstName = firstNameError

  const lastNameError = checkRequired(lastName, CONTACT_LIMITS.name)
  if (lastNameError) errors.lastName = lastNameError

  const emailError = checkRequired(email, CONTACT_LIMITS.email)
  if (emailError) errors.email = emailError
  else if (!EMAIL.test(email)) errors.email = 'invalid'

  // Optional and free text, so the only rule is the length cap.
  if (social.length > CONTACT_LIMITS.social) errors.social = 'tooLong'

  const messageError = checkRequired(message, CONTACT_LIMITS.message)
  if (messageError) errors.message = messageError

  if (Object.keys(errors).length > 0) {
    return { ok: false, errors }
  }

  return {
    ok: true,
    message: {
      firstName,
      lastName,
      email,
      social,
      contactType,
      // Never trusted from the client beyond being one of the three we serve.
      locale: typeof raw.locale === 'string' && isLocale(raw.locale) ? raw.locale : DEFAULT_LOCALE,
      message,
    },
  }
}

/** The name of the honeypot input. Hidden in the form; bots fill it. */
export const HONEYPOT_FIELD = 'company'

/**
 * Whether a submission looks automated.
 *
 * One signal: a field hidden from view, from the accessibility tree and from
 * the tab order, which anyone who cannot see it leaves empty. Bots fill every
 * input they find. It is trivially defeated by an attacker who looks at the
 * page once, and that is understood — it costs nothing, adds no third-party
 * script and no dependency, and stops the indiscriminate traffic that is almost
 * all form spam. The control against a determined abuser is the rate limit; see
 * `route.ts`.
 *
 * There WAS a second signal here: reject anything submitted within three
 * seconds of hydration, on the theory that nobody reads five labels and types a
 * message that fast. It is removed, and should not come back in that form.
 * Someone whose browser autofills their name and address and who pastes
 * a prepared message can beat three seconds honestly — and because a rejection
 * deliberately answers 200, they would be shown the success screen while their
 * enquiry was discarded. Silently losing a real enquiry is the exact failure
 * this page exists to fix; it is not worth the marginal spam a timer catches
 * that the honeypot does not.
 */
export function looksAutomated(body: unknown): boolean {
  if (typeof body !== 'object' || body === null) return true

  return text((body as Record<string, unknown>)[HONEYPOT_FIELD]) !== ''
}

/** The forwarded enquiry, as plain text. */
export function formatEnquiry(message: ContactMessage): string {
  return [
    `Name:    ${message.firstName} ${message.lastName}`,
    `Email:   ${message.email}`,
    message.social ? `Social:  ${message.social}` : null,
    message.contactType ? `Type:    ${message.contactType}` : null,
    `Locale:  ${message.locale}`,
    '',
    message.message,
  ]
    .filter((line) => line !== null)
    .join('\n')
}
