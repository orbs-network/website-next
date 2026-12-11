/**
 * The site's security headers and Content Security Policy (SPEC RB-25).
 *
 * A typed module under `src/` rather than literals in `next.config.ts`, for the
 * same reason as the redirect map: the config and its test import one source,
 * so the policy the test checks is the policy the site sends.
 *
 * HSTS is not here: Vercel sends it on every response already.
 */

import { WHITE_PAPERS } from '../content/pages/white-papers'

type Header = { key: string; value: string }
type HeaderRule = { source: string; headers: Header[] }

/** Where browsers send CSP violation reports. Trailing slash: `trailingSlash: true` would 308 the slashless form. */
export const CSP_REPORT_PATH = '/api/csp-report/'

/** The `Reporting-Endpoints` name the policy's `report-to` refers to. */
export const CSP_REPORT_GROUP = 'csp-endpoint'

/**
 * Google Analytics 4, as `@next/third-parties` loads it: `gtag.js` from the
 * Tag Manager host, hits to the collection hosts (`www.` and the regional
 * `region1.` style subdomains, plus `analytics.google.com`'s), and the image
 * fallback for browsers without `sendBeacon`. Google's published GA4 list,
 * minus the Google Signals hosts: advertising storage is always denied here
 * (`consent.ts`), so nothing reaches doubleclick.
 */
const GA = {
  script: ['https://*.googletagmanager.com'],
  connect: ['https://*.google-analytics.com', 'https://*.analytics.google.com', 'https://*.googletagmanager.com'],
  img: ['https://*.google-analytics.com', 'https://*.googletagmanager.com'],
} as const

/**
 * The report-only baseline. Scripts take `'unsafe-inline'` because nonces
 * force every page to render per request, and these pages are static by
 * design; every other directive stays strict.
 *
 * Beyond the spec's list:
 *  - `media-src` admits Contentful's video host: the blog renderer plays
 *    embedded video assets from it (`rich-text.tsx`), and `default-src 'self'`
 *    would block the first post that carries one.
 *  - `object-src 'self'` rather than `'none'`: the white-paper pages show
 *    their PDF inline in an `<object>` (`white-paper.tsx`), from our own
 *    `public/white-papers/docs/`. Same-origin only, and nothing user-supplied
 *    is served from this origin, so no third-party plugin content gets in.
 *
 * Left out on purpose: `frame-ancestors`, which browsers ignore in a
 * report-only policy (with a console warning on every page). It is enforced
 * instead, in `ENFORCED_POLICY`.
 */
export const REPORT_ONLY_POLICY = [
  "default-src 'self'",
  ["script-src 'self' 'unsafe-inline'", ...GA.script].join(' '),
  "style-src 'self' 'unsafe-inline'",
  ["img-src 'self' data: https://images.ctfassets.net", ...GA.img].join(' '),
  "font-src 'self'",
  ["connect-src 'self'", ...GA.connect].join(' '),
  "media-src 'self' https://videos.ctfassets.net",
  "object-src 'self'",
  "base-uri 'none'",
  "form-action 'self'",
  `report-uri ${CSP_REPORT_PATH}`,
  `report-to ${CSP_REPORT_GROUP}`,
].join('; ')

/**
 * Enforced from day one, unlike the rest: nothing on the site is meant to be
 * framed, and the burn tracker enforced it already. Site-wide, because a
 * framed page of ours could otherwise navigate in-app to any other page and
 * keep it framed (RB-19's client-side navigation gap).
 *
 * Contentful's draft preview is not affected: "Open preview" is a top-level
 * navigation, and `api/preview` refuses any request whose `Sec-Fetch-Dest` is
 * not `document`, so it has never worked in a frame.
 */
export const ENFORCED_POLICY = "frame-ancestors 'none'"

/**
 * The white papers' PDFs are the one thing the site frames, into its own
 * white-paper pages (`white-paper.tsx` shows `paper.pdf` in an `<object>`), so
 * their responses relax framing to same-origin instead of refusing it. Every
 * paper with a page, including the unlisted ones: `WHITE_PAPERS`, not the
 * categories.
 *
 * EXACT FILES, not the directory. A directory pattern also matches any
 * missing path under it, and the 404 there is the site's HTML shell: framed
 * same-origin, its client-side links would carry the whole site into the frame
 * without any page's own headers being checked again. The test checks each
 * path is a file in `public/`, so a rename cannot leave a rule pointing at a
 * 404.
 *
 * One gap remains and is accepted: Next matches sources case-insensitively and
 * config has no case-sensitive form, so a case variant of a PDF path (an HTML
 * 404) gets the relaxed pair too. Nothing can put it in a frame: `'self'`
 * requires every ancestor to be this origin, every page refuses all framing,
 * and the only frames on the site are the exact `paper.pdf` paths. Closing it
 * would take a `proxy.ts` comparing exact paths.
 */
export const EMBEDDED_PDFS: readonly string[] = [...new Set(WHITE_PAPERS.map((paper) => paper.pdf))]
const PDF_EMBED_HEADERS: Header[] = [
  { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
  { key: 'Content-Security-Policy', value: "frame-ancestors 'self'" },
]

/**
 * The spec's list without `browsing-topics=()`: current Chrome no longer
 * recognises the feature and logs a warning for it on every page (operator's
 * call to drop it).
 */
export const PERMISSIONS_POLICY = 'camera=(), microphone=(), geolocation=(), payment=(), usb=()'

/** Every response: pages, route handlers, `/_next/static` and `public/` files. */
const SITE_HEADERS: Header[] = [
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'Content-Security-Policy', value: ENFORCED_POLICY },
  { key: 'Content-Security-Policy-Report-Only', value: REPORT_ONLY_POLICY },
  { key: 'Reporting-Endpoints', value: `${CSP_REPORT_GROUP}="${CSP_REPORT_PATH}"` },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: PERMISSIONS_POLICY },
]

/**
 * The OIP-10 burn tracker's pages keep what their standalone page had beyond
 * the site set: no referrer at all to the explorers and price sources it links
 * to, and cross-origin isolation of the window and its resources.
 */
const BURN_TRACKER_PAGES = ['/oip10-burn', '/ko/oip10-burn', '/jp/oip10-burn']
const BURN_TRACKER_HEADERS: Header[] = [
  { key: 'Referrer-Policy', value: 'no-referrer' },
  { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
  { key: 'Cross-Origin-Resource-Policy', value: 'same-origin' },
]

/**
 * The rules for `next.config.ts`'s `headers()`.
 *
 * ORDER MATTERS. Next applies every rule whose source matches, in order, and
 * a later rule's value for a key replaces an earlier one's (documented under
 * "Header Overriding Behavior"). So the site-wide set comes first and the
 * per-route rules after it can only tighten or add; `security-headers.test.ts`
 * checks the merged result per path.
 */
export function securityHeaders(): HeaderRule[] {
  return [
    { source: '/:path*', headers: SITE_HEADERS },
    ...BURN_TRACKER_PAGES.flatMap((page) => [
      { source: page, headers: BURN_TRACKER_HEADERS },
      { source: `${page}/`, headers: BURN_TRACKER_HEADERS },
    ]),
    ...EMBEDDED_PDFS.map((pdf) => ({ source: pdf, headers: PDF_EMBED_HEADERS })),
    {
      // Its JSON is for the tracker's own pages only.
      source: '/api/oip10-burn/:path*',
      headers: [{ key: 'Cross-Origin-Resource-Policy', value: 'same-origin' }],
    },
  ]
}
