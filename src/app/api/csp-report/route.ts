import { formatSummary, reportFormat, summariseReports } from '@/lib/csp-report'
import { clientAddress, withinRateLimit } from '@/lib/rate-limit'

/**
 * Where browsers send Content Security Policy violation reports (SPEC RB-25).
 *
 * Reports are logged as one line each (directive and hosts, nothing personal:
 * see `csp-report.ts`), nothing is stored, and the answer is always an empty
 * 204 once a request is in an accepted shape. Reviewing these logs during the
 * report-only period is what decides when the policy can be enforced (RB-29).
 *
 * Other sites' browsers are refused, two ways. A Reporting API upload to
 * another origin needs a CORS preflight, which Next answers without
 * `Access-Control-Allow-Origin`, so it is never sent. A `report-uri` report
 * needs none: it goes `no-cors`, so any site can point its own policy here and
 * have its visitors post to us. Those carry `Sec-Fetch-Site: cross-site` and
 * are refused by `isCrossSiteReport` before they reach the rate limiter, where
 * they would spend the allowance of a visitor who may also read our pages.
 * Seen in Chrome against a second local origin. What is left is direct
 * posting, which the size cap and rate limit bound.
 */

/** Bigger than any real report (a few hundred bytes each, a batch of several in one). */
export const MAX_BODY_BYTES = 16 * 1024

/**
 * Whether a browser says this request came from another site. Our own pages'
 * `report-uri` reports say `same-origin`; Reporting API uploads and non-browser
 * clients send no `Sec-Fetch-Site` at all, so its absence is let through.
 */
function isCrossSiteReport(headers: Headers): boolean {
  const site = headers.get('sec-fetch-site')
  return site !== null && site !== 'same-origin'
}

const noContent = () => new Response(null, { status: 204 })

/**
 * The body as text, or null past `MAX_BODY_BYTES`. Read in chunks and
 * abandoned at the cap, so a large body costs no more than the cap to refuse;
 * a declared `Content-Length` over it is refused before reading anything.
 */
async function readCapped(request: Request): Promise<string | null> {
  const declared = Number(request.headers.get('content-length'))
  if (Number.isFinite(declared) && declared > MAX_BODY_BYTES) return null
  if (!request.body) return ''

  const reader = request.body.getReader()
  const chunks: Uint8Array[] = []
  let size = 0
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    size += value.byteLength
    if (size > MAX_BODY_BYTES) {
      await reader.cancel()
      return null
    }
    chunks.push(value)
  }
  return Buffer.concat(chunks).toString('utf8')
}

export async function POST(request: Request) {
  const format = reportFormat(request.headers.get('content-type'))
  if (format === null) return new Response(null, { status: 415 })
  if (isCrossSiteReport(request.headers)) return new Response(null, { status: 403 })

  // Before the body is read, so a flood costs no parsing. A limited client
  // still gets 204: browsers retry failed report uploads, and an error would
  // only bring the same reports back. Logged once per client per window, and
  // without the address.
  const limit = withinRateLimit('csp-report', clientAddress(request.headers), Date.now())
  if (!limit.allowed) {
    if (limit.firstBlock) console.warn('[csp-report] rate limited a client; dropping its reports this window')
    return noContent()
  }

  const text = await readCapped(request)
  if (text === null) return new Response(null, { status: 413 })

  let body: unknown
  try {
    body = JSON.parse(text)
  } catch {
    return new Response(null, { status: 400 })
  }

  const summaries = summariseReports(format, body)
  if (summaries === null) return new Response(null, { status: 400 })

  for (const summary of summaries) console.warn(formatSummary(summary))
  return noContent()
}
