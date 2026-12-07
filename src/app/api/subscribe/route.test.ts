import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { resetRateLimit } from '@/lib/rate-limit'
import { verifySubscribeToken } from '@/lib/subscribe-token'

/**
 * The route's job is to never claim a step that did not happen, and to put
 * nothing on the list itself: it sends a confirmation link, and `confirm/`
 * does the subscribing (double opt-in).
 *
 * The legacy newsletter posted to a Heroku host that has returned 404 for
 * years, behind a form that said thank you every time. Nobody noticed.
 */

// Exercise the installed SDK as well as the handler. Stub only the HTTP
// transport, so what is asserted is what Resend would receive.
const fetchResend = vi.fn()

const SECRET = 's'.repeat(40)

/** A same-origin JSON POST, which is what the guards expect to see. */
function post(body: unknown, url = 'https://www.orbs.com/api/subscribe/') {
  return new Request(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'sec-fetch-site': 'same-origin' },
    body: JSON.stringify(body),
  })
}

async function handle(body: unknown, url?: string) {
  const { POST } = await import('./route')
  return POST(post(body, url))
}

/** The JSON body of the one email sent. */
function sent() {
  expect(fetchResend).toHaveBeenCalledTimes(1)
  const [url, options] = fetchResend.mock.calls[0]
  expect(url).toBe('https://api.resend.com/emails')
  expect(options.method).toBe('POST')
  return JSON.parse(options.body) as { from: string; to: string; subject: string; text: string; html: string }
}

function linkIn(text: string): URL {
  const match = text.match(/https?:\/\/\S+/)
  if (!match) throw new Error(`no link in ${text}`)
  return new URL(match[0])
}

beforeEach(() => {
  vi.resetModules()
  resetRateLimit()
  fetchResend.mockReset()
  fetchResend.mockImplementation(() => Promise.resolve(Response.json({ id: 'e_1' })))
  vi.stubGlobal('fetch', fetchResend)
  vi.stubEnv('RESEND_API_KEY', 'test-key')
  vi.stubEnv('NEWSLETTER_FROM_EMAIL', '  Orbs <news@example.com>  ')
  vi.stubEnv('CONTACT_FROM_EMAIL', '')
  vi.stubEnv('SUBSCRIBE_TOKEN_SECRET', SECRET)
  vi.stubEnv('VERCEL', '')
  vi.stubEnv('VERCEL_URL', '')
  vi.stubEnv('VERCEL_BRANCH_URL', '')
  vi.stubEnv('VERCEL_PROJECT_PRODUCTION_URL', '')
})

afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})

describe('POST /api/subscribe', () => {
  it('sends a confirmation link and adds nobody to the list', async () => {
    const response = await handle({ email: 'ada@example.com', locale: 'en' })

    expect(response.status).toBe(200)
    expect(await response.json()).toEqual({ ok: true })
    const email = sent()
    expect(email.from).toBe('Orbs <news@example.com>')
    expect(email.to).toBe('ada@example.com')
    expect(email.subject).toBe('Orbs in your inbox')

    const link = linkIn(email.text)
    expect(link.origin).toBe('https://www.orbs.com')
    expect(link.pathname).toBe('/api/subscribe/confirm/')
    expect(verifySubscribeToken(link.searchParams.get('token'), SECRET, Date.now())).toEqual({
      ok: true,
      email: 'ada@example.com',
      locale: 'en',
    })
    expect(email.html).toContain(`href="${link.href.replace(/&/g, '&amp;')}"`)
  })

  it('writes the email in the page locale and binds it to the token', async () => {
    await handle({ email: 'ada@example.com', locale: 'ko' })

    const email = sent()
    expect(email.subject).toBe('Orbs 소식을 이메일로')
    expect(email.html).toContain('lang="ko"')
    const token = linkIn(email.text).searchParams.get('token')
    expect(verifySubscribeToken(token, SECRET, Date.now())).toMatchObject({ ok: true, locale: 'ko' })
  })

  it('falls back to English for a locale it does not know', async () => {
    await handle({ email: 'ada@example.com', locale: '../../etc/passwd' })

    expect(sent().subject).toBe('Orbs in your inbox')
  })

  it('puts nothing from the request in the email', async () => {
    await handle({ email: 'ada@example.com', name: '<a href="https://evil.example">win</a>', locale: 'en' })

    const email = sent()
    expect(email.html).not.toContain('evil')
    expect(email.text).not.toContain('evil')
    expect(email.html).not.toContain('ada@example.com')
  })

  it('never links to a host the request merely claims', async () => {
    await handle({ email: 'ada@example.com' }, 'https://evil.example/api/subscribe/')

    expect(linkIn(sent().text).origin).toBe('https://www.orbs.com')
  })

  it("links to this deployment's own host when Vercel names it", async () => {
    vi.stubEnv('VERCEL', '1')
    vi.stubEnv('VERCEL_BRANCH_URL', 'site-git-rebuild.example.app')
    await handle({ email: 'ada@example.com' }, 'https://site-git-rebuild.example.app/api/subscribe/')

    expect(linkIn(sent().text).origin).toBe('https://site-git-rebuild.example.app')
  })

  it('does NOT claim success when Resend reports an error', async () => {
    // The SDK returns failures as an `error` result rather than throwing.
    fetchResend.mockResolvedValue(Response.json({ name: 'validation_error', message: 'nope' }, { status: 422 }))

    expect((await handle({ email: 'ada@example.com' })).status).toBe(502)
  })

  it('sends from the contact form sender when NEWSLETTER_FROM_EMAIL is unset', async () => {
    vi.stubEnv('NEWSLETTER_FROM_EMAIL', '')
    vi.stubEnv('CONTACT_FROM_EMAIL', 'Orbs <noreply@example.com>')

    expect((await handle({ email: 'ada@example.com' })).status).toBe(200)
    expect(sent().from).toBe('Orbs <noreply@example.com>')
  })

  it('does not claim success when the SDK throws', async () => {
    fetchResend.mockRejectedValue(new Error('ECONNRESET'))

    expect((await handle({ email: 'ada@example.com' })).status).toBe(502)
  })

  it.each([
    ['RESEND_API_KEY', ''],
    ['NEWSLETTER_FROM_EMAIL', '   '],
    ['SUBSCRIBE_TOKEN_SECRET', ''],
    ['SUBSCRIBE_TOKEN_SECRET', 'too-short'],
  ])('fails loudly, sending nothing, when %s is %j', async (name, value) => {
    vi.stubEnv(name, value)
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})

    expect((await handle({ email: 'ada@example.com' })).status).toBe(500)
    expect(fetchResend).not.toHaveBeenCalled()
    // Names the variable; never prints a value.
    expect(error.mock.calls.flat().join(' ')).toContain(name)
    expect(error.mock.calls.flat().join(' ')).not.toContain(SECRET)
    error.mockRestore()
  })

  it('refuses a cross-origin request before doing anything else', async () => {
    const { POST } = await import('./route')
    const response = await POST(
      new Request('https://www.orbs.com/api/subscribe/', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'sec-fetch-site': 'cross-site' },
        body: JSON.stringify({ email: 'ada@example.com' }),
      })
    )

    expect(response.status).toBe(403)
    expect(fetchResend).not.toHaveBeenCalled()
  })

  it('refuses a cross-origin Origin header when Sec-Fetch-Site is absent', async () => {
    const { POST } = await import('./route')
    const response = await POST(
      new Request('https://www.orbs.com/api/subscribe/', {
        method: 'POST',
        headers: { 'content-type': 'application/json', origin: 'https://evil.example', host: 'www.orbs.com' },
        body: JSON.stringify({ email: 'ada@example.com' }),
      })
    )

    expect(response.status).toBe(403)
    expect(fetchResend).not.toHaveBeenCalled()
  })

  it('drops a filled honeypot with the same answer as success', async () => {
    const response = await handle({ email: 'ada@example.com', company: 'Acme' })

    expect(response.status).toBe(200)
    expect(await response.json()).toEqual({ ok: true })
    expect(fetchResend).not.toHaveBeenCalled()
  })

  it('accepts an invalid address without sending anything', async () => {
    // The browser already validated, so a real subscriber never gets here.
    const response = await handle({ email: 'not-an-email' })

    expect(response.status).toBe(200)
    expect(fetchResend).not.toHaveBeenCalled()
  })

  it('stops after the client rate limit and sends nothing more', async () => {
    for (let i = 0; i < 5; i += 1) await handle({ email: `a${i}@example.com` })
    const blocked = await handle({ email: 'six@example.com' })

    expect(blocked.status).toBe(200)
    expect(fetchResend).toHaveBeenCalledTimes(5)
  })

  it('limits confirmations to one inbox across clients, whatever the case of the address', async () => {
    const { POST } = await import('./route')
    for (let i = 0; i < 7; i += 1) {
      const request = post({ email: i % 2 ? 'Ada@Example.com' : 'ada@example.com' })
      request.headers.set('x-forwarded-for', `10.0.0.${i}`)
      expect((await POST(request)).status).toBe(200)
    }

    expect(fetchResend).toHaveBeenCalledTimes(5)
  })

  it('sends nothing to a display-name or multi-recipient address', async () => {
    for (const email of ['n1<victim@example.com>', 'a@example.com,victim@example.com']) {
      expect((await handle({ email })).status).toBe(200)
    }
    expect(fetchResend).not.toHaveBeenCalled()
  })

  it('counts plus-tag and Gmail dot variants of one inbox against the same limit', async () => {
    const { POST } = await import('./route')
    const variants = ['victim@gmail.com', 'victim+1@gmail.com', 'v.ictim@gmail.com', 'Victim+x@googlemail.com']
    for (let i = 0; i < 7; i += 1) {
      const request = post({ email: variants[i % variants.length] })
      request.headers.set('x-forwarded-for', `10.0.1.${i}`)
      expect((await POST(request)).status).toBe(200)
    }

    expect(fetchResend).toHaveBeenCalledTimes(5)
    // The limit is keyed by inbox; delivery still goes to the address given.
    expect(JSON.parse(fetchResend.mock.calls[1][1].body).to).toBe('victim+1@gmail.com')
  })
})
