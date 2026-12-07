import { NextRequest } from 'next/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { resetRateLimit } from '@/lib/rate-limit'
import { SUBSCRIBE_TOKEN_TTL_MS, signSubscribeToken } from '@/lib/subscribe-token'

/**
 * The second half of the double opt-in. Its promises: nobody is subscribed
 * without a token we signed for that address, a reader is told the truth
 * about how it went, and the redirect goes nowhere a request can choose.
 */

const fetchResend = vi.fn()
const SECRET = 's'.repeat(40)

function confirm(query: string, origin = 'https://www.orbs.com') {
  return new NextRequest(`${origin}/api/subscribe/confirm/${query}`)
}

async function handle(request: NextRequest) {
  const { GET } = await import('./route')
  return GET(request)
}

const token = (email = 'ada@example.com', locale: 'en' | 'ko' | 'ja' = 'en', now = Date.now()) =>
  signSubscribeToken({ email, locale }, SECRET, now)

const withToken = (value: string) => `?token=${encodeURIComponent(value)}`

beforeEach(() => {
  vi.resetModules()
  resetRateLimit()
  fetchResend.mockReset()
  fetchResend.mockImplementation(() => Promise.resolve(Response.json({ id: 'c_1', object: 'contact' })))
  vi.stubGlobal('fetch', fetchResend)
  vi.stubEnv('RESEND_API_KEY', 'test-key')
  vi.stubEnv('RESEND_SEGMENT_ID', '  test-segment  ')
  vi.stubEnv('SUBSCRIBE_TOKEN_SECRET', SECRET)
  vi.spyOn(console, 'info').mockImplementation(() => {})
  vi.spyOn(console, 'error').mockImplementation(() => {})
})

afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('GET /api/subscribe/confirm', () => {
  it('adds the address from a valid token, then lands on the home page', async () => {
    const response = await handle(confirm(withToken(token())))

    expect(response.status).toBe(303)
    expect(response.headers.get('location')).toBe('https://www.orbs.com/?newsletter=confirmed#newsletter')
    expect(fetchResend).toHaveBeenCalledTimes(1)
    const [url, options] = fetchResend.mock.calls[0]
    expect(url).toBe('https://api.resend.com/contacts')
    expect(JSON.parse(options.body)).toEqual({
      email: 'ada@example.com',
      segments: [{ id: 'test-segment' }],
      unsubscribed: false,
    })
  })

  it("lands on the reader's own locale", async () => {
    expect((await handle(confirm(withToken(token('ada@example.com', 'ja'))))).headers.get('location')).toBe(
      'https://www.orbs.com/jp/?newsletter=confirmed#newsletter'
    )
    expect((await handle(confirm(withToken(token('ada@example.com', 'ko'))))).headers.get('location')).toBe(
      'https://www.orbs.com/ko/?newsletter=confirmed#newsletter'
    )
  })

  it('treats an address already on the list as subscribed, clearing an old unsubscribe', async () => {
    // Create refused (Resend has no duplicate code), adding the existing contact works.
    fetchResend
      .mockResolvedValueOnce(Response.json({ name: 'validation_error', message: 'exists' }, { status: 422 }))
      .mockResolvedValueOnce(Response.json({ id: 'test-segment' }))
      .mockResolvedValueOnce(Response.json({ id: 'c_1', object: 'contact' }))

    const response = await handle(confirm(withToken(token())))

    expect(response.headers.get('location')).toContain('newsletter=confirmed')
    expect(fetchResend.mock.calls[1][0]).toBe('https://api.resend.com/contacts/ada@example.com/segments/test-segment')
    const [url, options] = fetchResend.mock.calls[2]
    expect(url).toBe('https://api.resend.com/contacts/ada@example.com')
    expect(options.method).toBe('PATCH')
    expect(JSON.parse(options.body)).toMatchObject({ unsubscribed: false })
  })

  it('says it failed when an existing contact cannot be resubscribed', async () => {
    fetchResend
      .mockResolvedValueOnce(Response.json({ name: 'validation_error', message: 'exists' }, { status: 422 }))
      .mockResolvedValueOnce(Response.json({ id: 'test-segment' }))
      .mockResolvedValueOnce(Response.json({ name: 'restricted_api_key', message: 'no' }, { status: 401 }))

    expect((await handle(confirm(withToken(token())))).headers.get('location')).toContain('newsletter=failed')
  })

  it('says it failed when Resend refuses both ways', async () => {
    fetchResend.mockResolvedValue(Response.json({ name: 'restricted_api_key', message: 'no' }, { status: 401 }))

    expect((await handle(confirm(withToken(token())))).headers.get('location')).toBe(
      'https://www.orbs.com/?newsletter=failed#newsletter'
    )
  })

  it('says it failed when the SDK throws', async () => {
    fetchResend.mockRejectedValue(new Error('ECONNRESET'))

    expect((await handle(confirm(withToken(token())))).headers.get('location')).toContain('newsletter=failed')
  })

  it('never puts an address with path characters into a Resend URL', async () => {
    fetchResend.mockResolvedValue(Response.json({ name: 'validation_error', message: 'no' }, { status: 422 }))

    const response = await handle(confirm(withToken(token('a/../../domains#@example.com'))))

    expect(response.headers.get('location')).toContain('newsletter=failed')
    expect(fetchResend).toHaveBeenCalledTimes(1)
    expect(fetchResend.mock.calls[0][0]).toBe('https://api.resend.com/contacts')
  })

  it('subscribes nobody for an expired link, and says so in its locale', async () => {
    const old = token('ada@example.com', 'ko', Date.now() - SUBSCRIBE_TOKEN_TTL_MS - 1000)

    const response = await handle(confirm(withToken(old)))

    expect(response.headers.get('location')).toBe('https://www.orbs.com/ko/?newsletter=expired#newsletter')
    expect(fetchResend).not.toHaveBeenCalled()
  })

  it.each([
    ['no token', ''],
    ['an empty token', '?token='],
    ['a tampered token', withToken(token().slice(0, -2) + 'xx')],
    [
      'a token from another secret',
      withToken(signSubscribeToken({ email: 'a@b.co', locale: 'ko' }, 'x'.repeat(40), 0)),
    ],
  ])('subscribes nobody for %s', async (_, query) => {
    const response = await handle(confirm(query))

    expect(response.status).toBe(303)
    expect(response.headers.get('location')).toBe('https://www.orbs.com/?newsletter=failed#newsletter')
    expect(fetchResend).not.toHaveBeenCalled()
  })

  it('cannot be pointed elsewhere by the request', async () => {
    const response = await handle(
      confirm(`${withToken(token())}&next=https://evil.example&redirect=//evil.example&locale=//evil.example`)
    )

    const location = new URL(response.headers.get('location')!)
    expect(location.origin).toBe('https://www.orbs.com')
    expect(location.pathname).toBe('/')
    expect(location.search).toBe('?newsletter=confirmed')
  })

  it.each([
    ['SUBSCRIBE_TOKEN_SECRET', ''],
    ['RESEND_API_KEY', ' '],
    ['RESEND_SEGMENT_ID', ''],
  ])('fails loudly, subscribing nobody, when %s is unset', async (name, value) => {
    vi.stubEnv(name, value)

    const response = await handle(confirm(withToken(token())))

    expect(response.headers.get('location')).toContain('newsletter=failed')
    expect(fetchResend).not.toHaveBeenCalled()
    expect(vi.mocked(console.error).mock.calls.flat().join(' ')).toContain(name)
  })

  it('stops after the rate limit', async () => {
    for (let i = 0; i < 5; i += 1) await handle(confirm(withToken(token())))
    const blocked = await handle(confirm(withToken(token())))

    expect(blocked.headers.get('location')).toContain('newsletter=failed')
    expect(fetchResend).toHaveBeenCalledTimes(5)
  })
})
