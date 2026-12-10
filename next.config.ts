import type { NextConfig } from 'next'
import createNextIntlPlugin from 'next-intl/plugin'
import { expandedRedirects, expandedTemporaryRedirects } from './src/lib/redirects'

// Points at the request config rather than the default `./i18n/request.ts`,
// because this project keeps source under `src/`.
const withNextIntl = createNextIntlPlugin('./src/i18n/request.ts')

/*
  TypeScript rather than `.mjs`, and for one reason: the redirect map is a
  typed module under `src/` that BOTH this file and its test import. A `.mjs`
  config cannot import TypeScript, and the alternative was keeping the map in
  plain JavaScript or writing it out twice — and a redirect map that exists in
  two places is a redirect map that will disagree with itself.

  Next transpiles this itself; see `next-config-ts/transpile-config`.
*/
/**
 * The OIP-10 burn tracker's pages, in each locale. They render in the site
 * layout (RB-19), so they take the site's CSP when RB-25 adds one; until then
 * the headers below keep what the standalone page had that the site does not
 * yet send. Its old page-only CSP is gone: `script-src 'self'` would block
 * Next's inline scripts, and it allowed Google Fonts, which the site does not
 * load. `frame-ancestors 'none'` is the one directive kept, alone, so the
 * pages still cannot be framed; on its own it restricts nothing else.
 */
const BURN_TRACKER_PAGES = ['/oip10-burn', '/ko/oip10-burn', '/jp/oip10-burn']

const nextConfig: NextConfig = {
  // Production serves post URLs with a trailing slash (`/Some-Post/`), and
  // every indexed URL and inbound link uses that form. Next's default would
  // 308 each of them to the slashless variant — one redirect hop on every
  // request to the entire archive. Matching production means zero hops.
  //
  //   https://www.orbs.com/SpookySwap-Integrates-dSLTP  ->  301  .../dSLTP/
  //
  // NB: this applies to route handlers too — see src/app/api/revalidate for
  // what that means for the Contentful webhook URL.
  trailingSlash: true,
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'images.ctfassets.net',
      },
    ],
  },
  // Enable React Compiler for automatic memoization (Next.js 16)
  reactCompiler: true,
  /**
   * Keep the legal and archived-article markdown in the deployment.
   *
   * `src/content/legal/index.ts` reads these with `fs` at module scope. Today
   * that happens at build, because every marketing route is fully static — so
   * strictly this is not needed. It is here so that stays true by design rather
   * than by luck: if one of those pages ever gains `revalidate` or a dynamic
   * API, the read moves to request time, and without the files traced into the
   * bundle it would fail in production while working locally.
   * The three inline product illustrations also read their reviewed SVG source
   * on the server; retain both theme variants if those routes become dynamic.
   */
  outputFileTracingIncludes: {
    '/**': [
      './src/content/legal/**',
      './src/content/archive/*.md',
      // Contentful snapshot: getPostBySlug falls back to it at request time.
      './src/app/lib/contentful-snapshot/*.json',
      './public/marketing/dperps/venue*.svg',
      './public/marketing/execution-services/*-interface*.svg',
    ],
  },
  /**
   * Permanent moves and temporary redirects during the inner-page refresh.
   *
   * The map and the rules that keep it honest live in `src/lib/redirects.ts` —
   * every destination must resolve to a real route. Permanent moves cannot
   * shadow live pages; temporary moves deliberately preserve them for restoration. Both are enforced by `src/lib/redirects.test.ts` rather than by
   * review, because a redirect pointing at a 404 looks exactly like a redirect
   * that works until somebody follows it.
   *
   * Sources carry the trailing slash, matching `trailingSlash: true`: the
   * canonical form is the slashed one, and matching the slashless variant would
   * cost a second hop before this rule ever fired.
   */
  async redirects() {
    return [...expandedRedirects(), ...expandedTemporaryRedirects()]
  },
  /**
   * Security headers for the OIP-10 burn tracker only; the rest of the site
   * waits for RB-25. HSTS is already sent by Vercel and is deliberately not
   * set here. No `noindex`: the pages are public. The price route keeps its
   * own Cache-Control and gets no CORS header (it is consumed same-origin
   * only).
   */
  async headers() {
    const burnTrackerHeaders = [
      { key: 'Content-Security-Policy', value: "frame-ancestors 'none'" },
      { key: 'X-Content-Type-Options', value: 'nosniff' },
      { key: 'Referrer-Policy', value: 'no-referrer' },
      { key: 'X-Frame-Options', value: 'DENY' },
      {
        key: 'Permissions-Policy',
        value: 'camera=(), microphone=(), geolocation=(), payment=(), usb=(), browsing-topics=()',
      },
      { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
      { key: 'Cross-Origin-Resource-Policy', value: 'same-origin' },
    ]
    return [
      ...BURN_TRACKER_PAGES.flatMap((page) => [
        { source: page, headers: burnTrackerHeaders },
        { source: `${page}/`, headers: burnTrackerHeaders },
      ]),
      {
        source: '/api/oip10-burn/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Cross-Origin-Resource-Policy', value: 'same-origin' },
        ],
      },
    ]
  },
}

export default withNextIntl(nextConfig)
