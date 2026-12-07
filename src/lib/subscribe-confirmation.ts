import { CANONICAL_ORIGIN, siteHost } from '@/app/lib/site'
import type { Locale } from '@/i18n/locales'

/**
 * The newsletter's double opt-in, the parts both routes share: settings, the
 * confirmation link and the email that carries it.
 *
 * Kept out of the route files because a Next route module may only export its
 * handlers and route config.
 */

/** Blank environment variables are not values. `??` does not catch `''`. */
export function setting(value: string | undefined): string | undefined {
  const trimmed = value?.trim()
  return trimmed === '' ? undefined : trimmed
}

/**
 * The origin the emailed link points at.
 *
 * The deployment that sent the email, so a preview's link confirms on that
 * preview (which has the same secret and the rebuild's routes), but only when
 * the request's host is one this deployment is known to answer to. The host
 * comes from the request, and a link to whatever host a caller claimed is the
 * one thing this email must never carry. Anything unrecognised gets the
 * canonical site.
 */
export function confirmationOrigin(requestUrl: string): string {
  const { host, hostname, origin } = new URL(requestUrl)
  const deployment = [
    process.env.VERCEL_URL,
    process.env.VERCEL_BRANCH_URL,
    process.env.VERCEL_PROJECT_PRODUCTION_URL,
  ].map(setting)
  if (host === siteHost || deployment.includes(host)) return `https://${host}`
  // A local server, off Vercel only: nothing on Vercel answers to localhost.
  if (!process.env.VERCEL && (hostname === 'localhost' || hostname === '127.0.0.1')) return origin
  return CANONICAL_ORIGIN
}

export function confirmationLink(origin: string, token: string): string {
  // Trailing slash: `trailingSlash: true` would otherwise 308 every click.
  return `${origin}/api/subscribe/confirm/?token=${encodeURIComponent(token)}`
}

export type ConfirmationCopy = { subject: string; intro: string; action: string }

const HTML_ESCAPES: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (c) => HTML_ESCAPES[c])
}

/**
 * The confirmation email. Every string in it is ours: catalog copy and a link
 * built from our origin and token. Nothing from the request reaches it, the
 * address included (it is only the recipient), so the email cannot be made to
 * say anything. Escaped anyway, so a catalog edit with a `<` in it stays text.
 */
export function confirmationEmail(
  copy: ConfirmationCopy,
  link: string,
  locale: Locale
): { subject: string; text: string; html: string } {
  return {
    subject: copy.subject,
    text: `${copy.intro}\n\n${copy.action}: ${link}\n`,
    html: [
      `<div lang="${locale}">`,
      `<p>${escapeHtml(copy.intro)}</p>`,
      `<p><a href="${escapeHtml(link)}">${escapeHtml(copy.action)}</a></p>`,
      '</div>',
    ].join('\n'),
  }
}
