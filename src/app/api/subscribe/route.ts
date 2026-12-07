import { NextResponse } from 'next/server'
import { Resend } from 'resend'
import { clientAddress, withinRateLimit } from '@/lib/rate-limit'
import { isSameOrigin } from '@/lib/same-origin'
import { DEFAULT_LOCALE, isLocale, type Locale } from '@/i18n/locales'
import {
  confirmationEmail,
  confirmationLink,
  confirmationOrigin,
  setting,
  type ConfirmationCopy,
} from '@/lib/subscribe-confirmation'
import { looksAutomated, mailboxKey, validateSubscribeMessage } from '@/lib/subscribe-message'
import { signSubscribeToken, subscribeTokenSecret } from '@/lib/subscribe-token'

/**
 * Starts a newsletter signup: sends a confirmation link to the address.
 *
 * Double opt-in. Nothing is added to the list here: the address receives an
 * email whose link carries a signed, expiring token (`@/lib/subscribe-token`),
 * and only `confirm/` writes to the Resend segment, once the owner of the
 * inbox has clicked it. This replaces the straight add of #145, which put any
 * address a caller typed on the list immediately.
 *
 * The cost is that this endpoint now SENDS mail to an address of the caller's
 * choosing, which the straight add never did. What keeps that from being worth
 * abusing:
 *  - the email holds no text from the request: subject, body and link are
 *    built from the catalog and our own token, so it cannot carry a message;
 *  - two rate limits, one per client and one per recipient, so a script
 *    rotating addresses still cannot bury one inbox (per instance; see
 *    `rate-limit.ts` for what that does and does not mean);
 *  - the same-origin check and the honeypot, as before.
 *
 * Every refusal that is not a misconfiguration or a failed send answers the
 * same plain 200, so the response says nothing about the address, and an
 * address already on the list gets the same email and the same answer as a
 * new one. The membership oracle the straight add had (Resend erroring on a
 * duplicate contact) is gone with it.
 *
 * The legacy newsletter posted to `orbs-website-mailer.herokuapp.com`, which
 * has returned 404 for long enough that nobody noticed.
 */

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

/**
 * Who the confirmation email is from: `NEWSLETTER_FROM_EMAIL`, else the contact
 * form's verified orbs.com sender. No sandbox default, for the reason
 * `CONTACT_FROM_EMAIL` has none (see .env.example): a sandbox sender passes
 * every smoke test and fails every real address.
 */
const FROM = setting(process.env.NEWSLETTER_FROM_EMAIL) ?? setting(process.env.CONTACT_FROM_EMAIL)

/**
 * A plain 200 whatever the reason.
 *
 * Same reasoning as the contact route: a form that answers "that address is
 * invalid" or "you are rate limited" answers questions for whoever is probing
 * it, and the browser has already run the same validation, so a real subscriber
 * never reaches this path. The detail goes to the log.
 */
function accepted() {
  return NextResponse.json({ ok: true })
}

/** The page's locale, sent by the form. Anything else is English: it only picks the email's language. */
function requestLocale(body: unknown): Locale {
  const value = (body as Record<string, unknown> | null)?.locale
  return typeof value === 'string' && isLocale(value) ? value : DEFAULT_LOCALE
}

/**
 * The email's words. Catalog keys awaiting Orbs copy (`needsOrbsCopy`), loaded
 * per locale the way `i18n/request.ts` loads catalogs, so one request does not
 * parse all three.
 */
async function emailCopy(locale: Locale): Promise<ConfirmationCopy> {
  const catalog = (await import(`../../../i18n/messages/${locale}.json`)).default
  const { emailSubject, emailIntro, emailAction } = catalog.needsOrbsCopy.newsletter
  return { subject: emailSubject, intro: emailIntro, action: emailAction }
}

export async function POST(request: Request) {
  // Before the rate limit, so a cross-site attack driving other people's
  // browsers at this endpoint cannot burn through THEIR allowances.
  if (!isSameOrigin(request.headers)) {
    return NextResponse.json({ ok: false }, { status: 403 })
  }

  if (!request.headers.get('content-type')?.startsWith('application/json')) {
    return NextResponse.json({ ok: false }, { status: 415 })
  }

  const address = clientAddress(request.headers)
  const limit = withinRateLimit('subscribe', address, Date.now())

  if (!limit.allowed) {
    if (limit.firstBlock) console.warn(`[subscribe] rate limited ${address}`)
    return accepted()
  }

  let body: unknown
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 })
  }

  if (looksAutomated(body)) {
    console.info('[subscribe] honeypot filled — dropped')
    return accepted()
  }

  const result = validateSubscribeMessage(body)

  if (!result.ok) {
    console.info(`[subscribe] rejected: ${JSON.stringify(result.errors)}`)
    return accepted()
  }

  const apiKey = setting(process.env.RESEND_API_KEY)
  const secret = subscribeTokenSecret()

  // Loud, and a failure the browser surfaces. A signup form that looks like it
  // works while every address is dropped is the exact state the legacy one has
  // been in for years. Names the variable, never its value.
  if (!apiKey || !FROM || !secret) {
    const missing = !apiKey
      ? 'RESEND_API_KEY'
      : !FROM
        ? 'NEWSLETTER_FROM_EMAIL or CONTACT_FROM_EMAIL'
        : 'SUBSCRIBE_TOKEN_SECRET'
    console.error(`[subscribe] misconfigured (${missing} is not set, or too short) — no confirmation was sent`)
    return NextResponse.json({ ok: false }, { status: 500 })
  }

  const email = result.message.email

  // Per recipient as well as per client: the client limit alone lets a script
  // that rotates addresses send one inbox as many confirmations as it likes.
  // Silent like the rest: the answer must not differ by address.
  // Keyed by inbox, not address, so `+tag` and Gmail dot variants share it.
  const recipient = withinRateLimit('subscribe-recipient', mailboxKey(email), Date.now())
  if (!recipient.allowed) {
    if (recipient.firstBlock) console.warn('[subscribe] recipient rate limited')
    return accepted()
  }

  const locale = requestLocale(body)
  const token = signSubscribeToken({ email, locale }, secret, Date.now())
  const message = confirmationEmail(
    await emailCopy(locale),
    confirmationLink(confirmationOrigin(request.url), token),
    locale
  )

  try {
    const { error } = await new Resend(apiKey).emails.send({ from: FROM, to: email, ...message })

    if (error) {
      // Told to the reader: a form that says "check your inbox" over a send
      // that failed is the legacy newsletter's failure in a new place.
      console.error(`[subscribe] Resend refused the confirmation: ${error.name} — ${error.message}`)
      return NextResponse.json({ ok: false }, { status: 502 })
    }
  } catch (cause) {
    console.error(`[subscribe] Resend threw: ${cause instanceof Error ? cause.message : String(cause)}`)
    return NextResponse.json({ ok: false }, { status: 502 })
  }

  return accepted()
}
