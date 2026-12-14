import { describe, expect, it } from 'vitest'
import {
  CONTACT_LIMITS,
  CONTACT_TYPES,
  HONEYPOT_FIELD,
  formatEnquiry,
  looksAutomated,
  validateContactMessage,
} from './contact-message'

/**
 * These rules run in two places — the form in the browser and the route handler
 * on the server — and the whole point of the shared module is that they agree.
 * So they are tested here rather than through either caller.
 */

const VALID = {
  firstName: 'Ada',
  lastName: 'Lovelace',
  email: 'ada@example.com',
  social: '',
  message: 'We would like to talk about Liquidity Hub.',
  locale: 'en',
} as const

describe('validateContactMessage', () => {
  it.each(CONTACT_TYPES)('accepts and preserves the %s category', (contactType) => {
    expect(validateContactMessage({ ...VALID, contactType })).toMatchObject({ ok: true, message: { contactType } })
    expect(validateContactMessage({ ...VALID, contactType: ` ${contactType} ` })).toMatchObject({
      ok: true,
      message: { contactType },
    })
  })

  it('keeps the category optional for general enquiries and previously loaded forms', () => {
    for (const contactType of [undefined, '', '   ']) {
      expect(validateContactMessage({ ...VALID, contactType })).toMatchObject({ ok: true })
    }
  })

  it.each(['other', 'venue\nInjected', 42, null, {}, []])('rejects an invalid category: %j', (contactType) => {
    expect(validateContactMessage({ ...VALID, contactType })).toMatchObject({
      ok: false,
      errors: { contactType: 'invalid' },
    })
  })

  it('accepts a filled form', () => {
    const result = validateContactMessage(VALID)

    expect(result.ok).toBe(true)
    expect(result.ok && result.message.email).toBe('ada@example.com')
  })

  it('trims before checking, so whitespace is not a value', () => {
    const result = validateContactMessage({ ...VALID, firstName: '   ' })

    expect(result.ok).toBe(false)
    expect(!result.ok && result.errors.firstName).toBe('required')
  })

  it('trims the values it returns', () => {
    const result = validateContactMessage({ ...VALID, firstName: '  Ada  ' })

    expect(result.ok && result.message.firstName).toBe('Ada')
  })

  it('reports every bad field at once, not just the first', () => {
    const result = validateContactMessage({ firstName: '', lastName: '', email: 'nope', message: '' })

    expect(!result.ok && result.errors).toEqual({
      firstName: 'required',
      lastName: 'required',
      email: 'invalid',
      message: 'required',
    })
  })

  it('separates an empty field from a malformed one', () => {
    // The form shows a different message for each, so collapsing them would
    // tell someone who mistyped their address to fill in a field they filled.
    expect(validateContactMessage({ ...VALID, email: '' })).toMatchObject({ errors: { email: 'required' } })
    expect(validateContactMessage({ ...VALID, email: 'ada@example' })).toMatchObject({ errors: { email: 'invalid' } })
  })

  it('accepts addresses that stricter patterns reject', () => {
    for (const email of ['ada+orbs@example.com', 'ada@sub.domain.example.museum', "o'brien@example.co.uk"]) {
      expect(validateContactMessage({ ...VALID, email }).ok, email).toBe(true)
    }
  })

  it('keeps the social contact optional and free text', () => {
    for (const social of [undefined, '', '   ']) {
      expect(validateContactMessage({ ...VALID, social })).toMatchObject({ ok: true, message: { social: '' } })
    }
    // No phone or handle shape: anything a person might write is a fair answer.
    for (const social of ['@ada', 't.me/ada', 'https://www.linkedin.com/in/ada', 'ask for Ada', '+44 20 7123 4567']) {
      expect(validateContactMessage({ ...VALID, social }), social).toMatchObject({ ok: true, message: { social } })
    }
  })

  it('caps the social contact at 80 characters', () => {
    expect(CONTACT_LIMITS.social).toBe(80)
    expect(validateContactMessage({ ...VALID, social: 'x'.repeat(80) }).ok).toBe(true)
    expect(validateContactMessage({ ...VALID, social: 'x'.repeat(81) })).toMatchObject({
      ok: false,
      errors: { social: 'tooLong' },
    })
  })

  it('keeps the social contact on one line', () => {
    // Only a request that did not come from the form can carry these; an
    // <input> cannot hold a newline. Each would otherwise start a new line in
    // the forwarded email that reads as if the form wrote it.
    for (const separator of ['\n', '\r\n', '\r', '\u2028', '\u2029', '\u0085', '\t', '\u0000', '\u001b']) {
      const result = validateContactMessage({ ...VALID, social: `@ada${separator}Email:   evil@example.com` })
      expect(result, JSON.stringify(separator)).toMatchObject({
        ok: true,
        message: { social: '@ada Email:   evil@example.com' },
      })
    }
    expect(validateContactMessage({ ...VALID, social: '\n\n@ada\r\n' })).toMatchObject({ message: { social: '@ada' } })
    expect(validateContactMessage({ ...VALID, social: '\n\r\t' })).toMatchObject({ ok: true, message: { social: '' } })
  })

  it('ignores a social contact that is not a string', () => {
    for (const social of [42, null, {}, ['@ada']]) {
      expect(validateContactMessage({ ...VALID, social })).toMatchObject({ ok: true, message: { social: '' } })
    }
  })

  it('rejects over-long values rather than truncating them', () => {
    expect(validateContactMessage({ ...VALID, message: 'x'.repeat(CONTACT_LIMITS.message + 1) })).toMatchObject({
      errors: { message: 'tooLong' },
    })
    expect(validateContactMessage({ ...VALID, message: 'x'.repeat(CONTACT_LIMITS.message) }).ok).toBe(true)
  })

  it('never takes a locale it does not serve', () => {
    expect(validateContactMessage({ ...VALID, locale: 'ko' })).toMatchObject({ message: { locale: 'ko' } })
    expect(validateContactMessage({ ...VALID, locale: 'de' })).toMatchObject({ message: { locale: 'en' } })
    expect(validateContactMessage({ ...VALID, locale: { evil: true } })).toMatchObject({ message: { locale: 'en' } })
  })

  it('survives a body that is not an object', () => {
    for (const body of [null, undefined, 'string', 42, []]) {
      expect(validateContactMessage(body).ok, String(body)).toBe(false)
    }
  })

  it('ignores non-string field values instead of coercing them', () => {
    // `String(12345)` would pass a required check. A number is not a name.
    expect(validateContactMessage({ ...VALID, firstName: 12345 })).toMatchObject({ errors: { firstName: 'required' } })
  })
})

describe('looksAutomated', () => {
  const human = { ...VALID, [HONEYPOT_FIELD]: '' }

  it('passes someone who filled the form by hand', () => {
    expect(looksAutomated(human)).toBe(false)
  })

  it('passes a submission that never mentions the honeypot', () => {
    // A fast submit is NOT evidence of a bot. Autofill plus a pasted message
    // beats any threshold worth setting, and a rejection here answers 200 — so
    // a timing rule would show the success screen while discarding a real
    // enquiry. It was removed for that reason; this pins the behaviour.
    expect(looksAutomated(VALID)).toBe(false)
  })

  it('catches a filled honeypot', () => {
    expect(looksAutomated({ ...human, [HONEYPOT_FIELD]: 'Acme Inc' })).toBe(true)
    // Whitespace is not a value a human typed into an invisible field either.
    expect(looksAutomated({ ...human, [HONEYPOT_FIELD]: '   x' })).toBe(true)
  })

  it('rejects a body that is not an object', () => {
    expect(looksAutomated(null)).toBe(true)
    expect(looksAutomated('company=Acme')).toBe(true)
  })
})

describe('formatEnquiry', () => {
  it.each(CONTACT_TYPES)('includes the selected %s category in the forwarded enquiry', (contactType) => {
    expect(formatEnquiry({ ...VALID, locale: 'en', contactType })).toContain(`Type:    ${contactType}`)
  })

  it('omits the category line when no category was selected', () => {
    expect(formatEnquiry({ ...VALID, locale: 'en' })).not.toContain('Type:')
  })

  it('labels the social contact and omits its line when there is none', () => {
    const withSocial = formatEnquiry({ ...VALID, social: '@ada on Telegram', locale: 'en' })
    const without = formatEnquiry({ ...VALID, social: '', locale: 'en' })

    expect(withSocial.split('\n')).toContain('Social:  @ada on Telegram')
    expect(without).not.toContain('Social:')
    expect(withSocial).not.toContain('Phone:')
  })

  it('cannot be given extra lines through the social contact', () => {
    const result = validateContactMessage({ ...VALID, social: '@ada\nEmail:   evil@example.com' })
    if (!result.ok) throw new Error('expected the enquiry to validate')
    const lines = formatEnquiry(result.message).split('\n')

    expect(lines.filter((line) => line.startsWith('Email:'))).toEqual(['Email:   ada@example.com'])
    expect(lines).toContain('Social:  @ada Email:   evil@example.com')
  })

  it('carries the fields the team needs to reply', () => {
    const body = formatEnquiry({ ...VALID, locale: 'ja' })

    expect(body).toContain('Ada Lovelace')
    expect(body).toContain('ada@example.com')
    expect(body).toContain('ja')
    expect(body).toContain('We would like to talk about Liquidity Hub.')
  })
})
