import { NextResponse, type NextRequest } from 'next/server'
import { Resend } from 'resend'
import { localeHref } from '@/i18n/availability'
import { DEFAULT_LOCALE, type Locale } from '@/i18n/locales'
import { clientAddress, withinRateLimit } from '@/lib/rate-limit'
import { setting } from '@/lib/subscribe-confirmation'
import { CONFIRM_PARAM, type ConfirmOutcome } from '@/lib/subscribe-message'
import { subscribeTokenSecret, verifySubscribeToken } from '@/lib/subscribe-token'

/**
 * The link in the confirmation email: the second half of the double opt-in.
 *
 * Verifies the token (`@/lib/subscribe-token`) and only then adds the address
 * to the Resend segment, then sends the reader to the home page in their
 * locale, where the newsletter block shows how it went.
 *
 * The redirect is never to anything the request names. Its path is the home
 * page for one of three locales from the token's allowlist, and its query is
 * one of three fixed outcomes, so there is no parameter to point it elsewhere.
 *
 * A GET that writes, because a link in an email can only be a GET. Mail
 * scanners that open links will therefore confirm on the reader's behalf; the
 * token still proves the email reached that inbox, which is what double
 * opt-in is for.
 */

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

/** The segment that receives subscribers. Required, no fallback: see .env.example. */
const SEGMENT_ID = setting(process.env.RESEND_SEGMENT_ID)

/** Characters that would change the meaning of a URL path segment. */
const PATH_UNSAFE = /[/?#%\\]/

/** 303 so the browser follows with a GET and the confirm URL is not what a refresh repeats. */
function land(request: NextRequest, locale: Locale, outcome: ConfirmOutcome) {
  const target = new URL(localeHref('/', locale), request.url)
  target.search = `?${CONFIRM_PARAM}=${outcome}`
  target.hash = 'newsletter'
  return NextResponse.redirect(target, 303)
}

/**
 * Adds the address to the segment, treating "already there" as done.
 *
 * Resend has no duplicate error code to recognise (the subscribe route's
 * history records the search), so a refused create is followed by adding the
 * existing contact to the segment by address. If that works, the reader is
 * subscribed, which is what they clicked for; if both fail, they are not, and
 * are told so.
 */
async function subscribe(apiKey: string, segmentId: string, email: string): Promise<boolean> {
  const resend = new Resend(apiKey)
  const created = await resend.contacts.create({ email, segments: [{ id: segmentId }], unsubscribed: false })
  if (!created.error) return true

  const refused = `[subscribe/confirm] Resend refused the contact: ${created.error.name} — ${created.error.message}`

  // The SDK puts the address into the request PATH unencoded
  // (`/contacts/${email}/segments/…`), and a valid local part may hold `/`,
  // `?`, `#` or `%`. Such an address would steer our key at another endpoint,
  // so it gets no fallback: the create above already failed for it.
  if (PATH_UNSAFE.test(email)) {
    console.error(`${refused}; no segment fallback for an address the SDK cannot put in a path`)
    return false
  }

  const added = await resend.contacts.segments.add({ email, segmentId })
  if (added.error) {
    console.error(`${refused}; then ${added.error.name} — ${added.error.message}`)
    return false
  }

  // Segment membership leaves the contact's global `unsubscribed` flag alone,
  // and broadcasts skip a contact with it set. A signed confirm click is fresh
  // consent, so clear it; if that fails, the reader is not really subscribed.
  const resubscribed = await resend.contacts.update({ email, unsubscribed: false })
  if (resubscribed.error) {
    console.error(`${refused}; added to the segment, then ${resubscribed.error.name} — ${resubscribed.error.message}`)
    return false
  }
  return true
}

export async function GET(request: NextRequest) {
  const secret = subscribeTokenSecret()
  const apiKey = setting(process.env.RESEND_API_KEY)

  if (!secret || !apiKey || !SEGMENT_ID) {
    const missing = !secret ? 'SUBSCRIBE_TOKEN_SECRET' : !apiKey ? 'RESEND_API_KEY' : 'RESEND_SEGMENT_ID'
    console.error(`[subscribe/confirm] misconfigured (${missing} is not set, or too short) — nobody was subscribed`)
    return land(request, DEFAULT_LOCALE, 'failed')
  }

  const address = clientAddress(request.headers)
  const limit = withinRateLimit('subscribe-confirm', address, Date.now())
  if (!limit.allowed) {
    if (limit.firstBlock) console.warn(`[subscribe/confirm] rate limited ${address}`)
    return land(request, DEFAULT_LOCALE, 'failed')
  }

  const result = verifySubscribeToken(request.nextUrl.searchParams.get('token'), secret, Date.now())

  if (!result.ok) {
    // The reason goes to the log; the reader sees "expired" or "failed".
    console.info(`[subscribe/confirm] token refused: ${result.reason}`)
    return result.reason === 'expired'
      ? land(request, result.locale, 'expired')
      : land(request, DEFAULT_LOCALE, 'failed')
  }

  try {
    if (!(await subscribe(apiKey, SEGMENT_ID, result.email))) return land(request, result.locale, 'failed')
  } catch (cause) {
    console.error(`[subscribe/confirm] Resend threw: ${cause instanceof Error ? cause.message : String(cause)}`)
    return land(request, result.locale, 'failed')
  }

  return land(request, result.locale, 'confirmed')
}
