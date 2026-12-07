import { createHmac, timingSafeEqual } from 'node:crypto'
import { isLocale, type Locale } from '@/i18n/locales'
import { validateSubscribeMessage } from '@/lib/subscribe-message'

/**
 * The newsletter's double opt-in token: the link in the confirmation email.
 *
 * Stateless on purpose. The token carries the address, the reader's locale and
 * an expiry, signed with HMAC-SHA256 under `SUBSCRIBE_TOKEN_SECRET`, so the
 * confirm route needs no store to check it: a serverless function has nowhere
 * durable to keep pending signups, and adding a database for this would be a
 * larger attack surface than the token.
 *
 *   v1.<base64url(JSON {e, l, x})>.<base64url(HMAC)>
 *
 * What this gives: only someone holding the secret can mint a token, a token
 * confirms exactly the address it was issued for, and it stops working after
 * `SUBSCRIBE_TOKEN_TTL_MS`. What it does not: the payload is signed, not
 * encrypted, so the address is readable by anyone who has the link. That
 * someone is the address's owner, who already knows it.
 *
 * A token can be used more than once until it expires. Confirming twice adds
 * an address that is already on the list, which is harmless, and is what a
 * reader who clicks the link again expects to see succeed.
 */

const VERSION = 'v1'

/**
 * Mixed into every signature, so the secret cannot be lifted to sign anything
 * else even if it is ever shared with another purpose by mistake.
 */
const PURPOSE = 'orbs-newsletter-confirm'

/** How long a confirmation link works: two days. */
export const SUBSCRIBE_TOKEN_TTL_MS = 48 * 60 * 60 * 1000

/**
 * The shortest secret accepted. 32 characters of `openssl rand -base64 32`
 * output is well over 128 bits; anything shorter is treated as unset, so a
 * placeholder like "changeme" fails loudly instead of signing tokens.
 */
export const SUBSCRIBE_TOKEN_MIN_SECRET = 32

/** Longer than any token this module mints; anything bigger is not one. */
const MAX_TOKEN_LENGTH = 1024

export type SubscribeTokenClaims = { email: string; locale: Locale }

export type SubscribeTokenResult =
  | { ok: true; email: string; locale: Locale }
  /** Signature good, link too old. The locale is trustworthy, so the reader lands on their own page. */
  | { ok: false; reason: 'expired'; locale: Locale }
  | { ok: false; reason: 'malformed' | 'signature' }

function sign(body: string, secret: string): Buffer {
  return createHmac('sha256', secret).update(`${PURPOSE}.${VERSION}.${body}`).digest()
}

export function signSubscribeToken(claims: SubscribeTokenClaims, secret: string, now: number): string {
  const body = Buffer.from(
    JSON.stringify({ e: claims.email, l: claims.locale, x: now + SUBSCRIBE_TOKEN_TTL_MS }),
    'utf8'
  ).toString('base64url')
  return `${VERSION}.${body}.${sign(body, secret).toString('base64url')}`
}

export function verifySubscribeToken(token: unknown, secret: string, now: number): SubscribeTokenResult {
  if (typeof token !== 'string' || token.length > MAX_TOKEN_LENGTH) return { ok: false, reason: 'malformed' }

  const parts = token.split('.')
  if (parts.length !== 3 || parts[0] !== VERSION) return { ok: false, reason: 'malformed' }
  const [, body, signature] = parts

  const expected = sign(body, secret)
  const given = Buffer.from(signature, 'base64url')
  // `timingSafeEqual` throws on a length mismatch, and the length of a
  // SHA-256 digest is public anyway, so comparing it first leaks nothing.
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) {
    return { ok: false, reason: 'signature' }
  }

  // Past this point the payload is ours: anything wrong with it is a bug in
  // the signer, still answered as malformed rather than trusted.
  let claims: unknown
  try {
    claims = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'))
  } catch {
    return { ok: false, reason: 'malformed' }
  }
  const { e, l, x } = (claims ?? {}) as Record<string, unknown>
  if (typeof e !== 'string' || typeof l !== 'string' || !isLocale(l) || typeof x !== 'number' || !Number.isFinite(x)) {
    return { ok: false, reason: 'malformed' }
  }
  const valid = validateSubscribeMessage({ email: e })
  if (!valid.ok || valid.message.email !== e) return { ok: false, reason: 'malformed' }

  if (now > x) return { ok: false, reason: 'expired', locale: l }
  return { ok: true, email: e, locale: l }
}

/** The secret from the environment, or undefined when it is missing or too short to trust. */
export function subscribeTokenSecret(): string | undefined {
  const secret = process.env.SUBSCRIBE_TOKEN_SECRET?.trim()
  return secret && secret.length >= SUBSCRIBE_TOKEN_MIN_SECRET ? secret : undefined
}
