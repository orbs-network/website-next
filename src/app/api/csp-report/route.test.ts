import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { resetRateLimit } from '@/lib/rate-limit'
import { MAX_BODY_BYTES, POST } from './route'

const report = {
  'csp-report': {
    'document-uri': 'https://www.orbs.com/faq/?q=1',
    'effective-directive': 'connect-src',
    'blocked-uri': 'https://rpc.example/v1/key123',
    disposition: 'report',
  },
}

function post(body: BodyInit | null, headers: Record<string, string> = {}, address = '203.0.113.7') {
  return POST(
    new Request('https://www.orbs.com/api/csp-report/', {
      method: 'POST',
      headers: { 'content-type': 'application/csp-report', 'x-forwarded-for': address, ...headers },
      body,
    })
  )
}

let warn: ReturnType<typeof vi.spyOn>

beforeEach(() => {
  resetRateLimit()
  warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
})

afterEach(() => {
  warn.mockRestore()
})

describe('POST /api/csp-report/', () => {
  it('logs a report-uri report as one line of directive and hosts, and returns 204', async () => {
    const response = await post(JSON.stringify(report))
    expect(response.status).toBe(204)
    expect(await response.text()).toBe('')
    expect(warn.mock.calls).toEqual([['[csp-report] report connect-src blocked=rpc.example page=www.orbs.com']])
  })

  it('accepts a Reporting API batch', async () => {
    const batch = [
      {
        type: 'csp-violation',
        body: {
          effectiveDirective: 'img-src',
          blockedURL: 'https://cdn.example/a.png',
          documentURL: 'https://www.orbs.com/',
          disposition: 'report',
        },
      },
    ]
    const response = await post(JSON.stringify(batch), { 'content-type': 'application/reports+json' })
    expect(response.status).toBe(204)
    expect(warn.mock.calls).toEqual([['[csp-report] report img-src blocked=cdn.example page=www.orbs.com']])
  })

  it('never logs the client address, path or query', async () => {
    await post(JSON.stringify(report))
    const logged = warn.mock.calls.flat().join('\n')
    expect(logged).not.toContain('203.0.113.7')
    expect(logged).not.toMatch(/key123|\?q=|\/faq/)
  })

  it.each(['cross-site', 'same-site', 'none'])(
    'refuses a report a browser marks Sec-Fetch-Site: %s with 403, before it spends the rate limit',
    async (site) => {
      for (let i = 0; i < 6; i++) {
        expect((await post(JSON.stringify(report), { 'sec-fetch-site': site })).status).toBe(403)
      }
      expect(warn).not.toHaveBeenCalled()
      // The same address still has its whole allowance for our own pages.
      expect((await post(JSON.stringify(report), { 'sec-fetch-site': 'same-origin' })).status).toBe(204)
      expect(warn).toHaveBeenCalledTimes(1)
    }
  )

  it('refuses other content types with 415', async () => {
    for (const type of ['application/json', 'text/plain', 'application/x-www-form-urlencoded']) {
      expect((await post(JSON.stringify(report), { 'content-type': type })).status).toBe(415)
    }
    expect(warn).not.toHaveBeenCalled()
  })

  it('refuses a body over the cap with 413, by declared length or by size read', async () => {
    const big = JSON.stringify({ 'csp-report': { pad: 'x'.repeat(MAX_BODY_BYTES) } })
    expect((await post(big)).status).toBe(413)
    const stream = new ReadableStream<Uint8Array>({
      start(controller) {
        for (let i = 0; i < 20; i++) controller.enqueue(new Uint8Array(1024).fill(32))
        controller.close()
      },
    })
    const response = await POST(
      new Request('https://www.orbs.com/api/csp-report/', {
        method: 'POST',
        headers: { 'content-type': 'application/csp-report', 'x-forwarded-for': '198.51.100.1' },
        body: stream,
        duplex: 'half',
      } as RequestInit & { duplex: 'half' })
    )
    expect(response.status).toBe(413)
    expect(warn).not.toHaveBeenCalled()
  })

  it('refuses malformed JSON and bodies of the wrong shape with 400', async () => {
    expect((await post('{not json')).status).toBe(400)
    expect((await post(JSON.stringify([report]))).status).toBe(400)
  })

  it('rate limits each client, answering 204 and logging the block once without the address', async () => {
    for (let i = 0; i < 5; i++) expect((await post(JSON.stringify(report))).status).toBe(204)
    warn.mockClear()
    for (let i = 0; i < 3; i++) expect((await post(JSON.stringify(report))).status).toBe(204)
    expect(warn.mock.calls).toEqual([['[csp-report] rate limited a client; dropping its reports this window']])
    // Another client still gets through.
    warn.mockClear()
    await post(JSON.stringify(report), {}, '198.51.100.2')
    expect(warn).toHaveBeenCalledTimes(1)
  })
})
