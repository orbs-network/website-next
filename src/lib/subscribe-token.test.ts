import { createHmac } from 'node:crypto'
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  SUBSCRIBE_TOKEN_TTL_MS,
  signSubscribeToken,
  subscribeTokenSecret,
  verifySubscribeToken,
} from './subscribe-token'

const SECRET = 'a'.repeat(40)
const NOW = Date.UTC(2026, 11, 7, 12)

afterEach(() => {
  vi.unstubAllEnvs()
})

describe('subscribe token', () => {
  it('round-trips the address and locale', () => {
    const token = signSubscribeToken({ email: 'ada@example.com', locale: 'ko' }, SECRET, NOW)
    expect(verifySubscribeToken(token, SECRET, NOW + 1000)).toEqual({
      ok: true,
      email: 'ada@example.com',
      locale: 'ko',
    })
  })

  it('is URL-safe as it stands', () => {
    const token = signSubscribeToken({ email: 'a+b/c=d@example.com', locale: 'en' }, SECRET, NOW)
    expect(token).toMatch(/^v1\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/)
  })

  it('works until the expiry and not after', () => {
    const token = signSubscribeToken({ email: 'ada@example.com', locale: 'ja' }, SECRET, NOW)
    expect(verifySubscribeToken(token, SECRET, NOW + SUBSCRIBE_TOKEN_TTL_MS).ok).toBe(true)
    expect(verifySubscribeToken(token, SECRET, NOW + SUBSCRIBE_TOKEN_TTL_MS + 1)).toEqual({
      ok: false,
      reason: 'expired',
      locale: 'ja',
    })
  })

  it('refuses a token signed with another secret', () => {
    const token = signSubscribeToken({ email: 'ada@example.com', locale: 'en' }, 'b'.repeat(40), NOW)
    expect(verifySubscribeToken(token, SECRET, NOW)).toEqual({ ok: false, reason: 'signature' })
  })

  it('refuses a payload swapped for another address', () => {
    const token = signSubscribeToken({ email: 'ada@example.com', locale: 'en' }, SECRET, NOW)
    const [v, , sig] = token.split('.')
    const forged = Buffer.from(JSON.stringify({ e: 'eve@example.com', l: 'en', x: NOW + 1000 })).toString('base64url')
    expect(verifySubscribeToken(`${v}.${forged}.${sig}`, SECRET, NOW)).toEqual({ ok: false, reason: 'signature' })
  })

  it('refuses an extended expiry', () => {
    const token = signSubscribeToken({ email: 'ada@example.com', locale: 'en' }, SECRET, NOW)
    const [v, , sig] = token.split('.')
    const later = Buffer.from(JSON.stringify({ e: 'ada@example.com', l: 'en', x: NOW * 2 })).toString('base64url')
    expect(verifySubscribeToken(`${v}.${later}.${sig}`, SECRET, NOW)).toEqual({ ok: false, reason: 'signature' })
  })

  it('refuses a flipped signature byte and a truncated signature', () => {
    const token = signSubscribeToken({ email: 'ada@example.com', locale: 'en' }, SECRET, NOW)
    const last = token.at(-1) === 'A' ? 'B' : 'A'
    expect(verifySubscribeToken(token.slice(0, -1) + last, SECRET, NOW).ok).toBe(false)
    expect(verifySubscribeToken(token.slice(0, -4), SECRET, NOW)).toEqual({ ok: false, reason: 'signature' })
  })

  it.each([
    ['not a string', 42],
    ['empty', ''],
    ['two parts', 'v1.abc'],
    ['wrong version', 'v2.abc.def'],
    ['oversized', `v1.${'a'.repeat(2000)}.b`],
  ])('treats %s as malformed', (_, token) => {
    expect(verifySubscribeToken(token, SECRET, NOW)).toEqual({ ok: false, reason: 'malformed' })
  })

  it('does not trust a correctly signed payload that is not an address and a locale', () => {
    const mint = (claims: unknown) => {
      const body = Buffer.from(JSON.stringify(claims)).toString('base64url')
      const sig = createHmac('sha256', SECRET).update(`orbs-newsletter-confirm.v1.${body}`).digest('base64url')
      return `v1.${body}.${sig}`
    }
    // Sanity: the helper mints what the module accepts.
    expect(verifySubscribeToken(mint({ e: 'ada@example.com', l: 'en', x: NOW + 1 }), SECRET, NOW).ok).toBe(true)

    for (const claims of [
      { e: 'not an address', l: 'en', x: NOW + 1 },
      { e: ' ada@example.com', l: 'en', x: NOW + 1 },
      { e: 'ada@example.com', l: 'fr', x: NOW + 1 },
      { e: 'ada@example.com', l: 'en', x: 'later' },
      null,
    ]) {
      expect(verifySubscribeToken(mint(claims), SECRET, NOW)).toEqual({ ok: false, reason: 'malformed' })
    }
  })

  it('reads the secret from the environment and ignores one too short to trust', () => {
    vi.stubEnv('SUBSCRIBE_TOKEN_SECRET', `  ${SECRET}  `)
    expect(subscribeTokenSecret()).toBe(SECRET)
    vi.stubEnv('SUBSCRIBE_TOKEN_SECRET', 'changeme')
    expect(subscribeTokenSecret()).toBeUndefined()
    vi.stubEnv('SUBSCRIBE_TOKEN_SECRET', '')
    expect(subscribeTokenSecret()).toBeUndefined()
  })
})
