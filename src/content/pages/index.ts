/**
 * Every marketing page path, locale-independent and without a trailing slash.
 *
 * Deliberately data only — no component imports. `src/app/lib/routes.ts` reads
 * this to reserve root segments, and routes.ts is imported by `lib/api.ts` and
 * most pages. If this file pulled in page components, that chain would close
 * into a cycle (routes -> registry -> page -> routes).
 *
 * The component for each path lives in `src/app/marketing/registry.tsx`, or for
 * the rebuilt pages (`REBUILT_PAGE_PATHS`) in a route file per locale; the
 * registry is typed against this list so the two cannot drift.
 *
 * Marketing pages are served from the site root alongside blog slugs, so every
 * entry here is also a slug that a post must not use — see
 * `RESERVED_ROOT_SEGMENTS`.
 */
export const MARKETING_PAGE_PATHS = [
  '/dtwap',
  '/dlimit',
  '/dsltp',
  '/dperps',
  '/liquidity-hub',
  '/agentic',
  '/ai/skills',
  '/ai/skills/spot-advanced-swap-orders',
  '/institutional',
  // Legal. Rendered from markdown rather than catalog copy — see
  // `src/content/legal/index.ts` for why long-form documents are stored
  // differently from UI strings.
  '/privacy-policy',
  '/terms-of-use',
  '/accessibility-declaration',
  // What the site stores and when. English-only: it describes this codebase's
  // behaviour, and a stale translation of that is worse than none.
  '/cookies',
  '/liquidity-hub-terms-of-use',
  /*
    Carried over from the legacy site by #38, which found them live with no
    route here. The disclaimer covers two shipping products and the grant terms
    a live programme; the contest rules are from 2021 and concluded, so they are
    archived — the URL works, nothing advertises it.
  */
  '/dtwap-dlimit-disclaimer',
  '/orbs-ecosystem-grant-program-terms-and-conditions',
  '/ORBS-NFT-CONTEST-OFFICIAL-RULES',
  '/challenge',
  // Undated legacy tutorial, preserved outside the dated Contentful feed.
  '/tetra-orbs-staking-wallet-tutorial',
  // The FAQ (rebuilt, RB-16).
  '/faq',
  // The dTWAP and dLIMIT FAQ. Same markdown-document treatment as the legal
  // pages; `##` is a section and `###` a question.
  '/dtwap-and-dlimit-faq',
  // Contract audit reports and product-specific security controls (rebuilt, RB-14).
  '/security-and-audits',
  // The white-paper index. Individual papers live at /white-papers/<slug> as a
  // separate English-only route, not through this registry — each is a wrapper
  // around one PDF that exists in a single language.
  '/white-papers',
  // The Orbs network overview. Composed from the shared marketing library.
  '/overview',
  // Venues, solvers and chains running on Orbs (rebuilt, RB-15).
  '/ecosystem',
  // Network section: the Lambda/VM compute layer.
  '/execution-services',
  // Network section: proof of stake, guardians and delegators.
  '/pos',
  // Network section: OIPs and Snapshot votes. Replaced `/governance-blog` (RB-13).
  '/governance',
  // The Orbs PoS contracts on Ethereum. Not in the legacy nav — reachable only
  // from blog posts, which is how it was missed until the #32 triage.
  '/smart-contracts',
  // The Open DeFi Notification Protocol.
  '/notifications',
  // Logos, colour, type and messaging, with the downloads (rebuilt, RB-18).
  '/brand-assets',
  // The OIP-10 burn tracker: the live app in the site layout (rebuilt, RB-19).
  // It was a standalone static page in `public/oip10-burn/` until then.
  '/oip10-burn',
  // The contact form, posting to `/api/contact`. The only marketing page with a
  // server-side dependency beyond the catalog.
  '/contact',
  // The TON Access RPC gateway, with the code-example selector.
  '/ton-access',
  // The TON.Vote DAO governance tool.
  '/ton-vote',
  // For Exchanges & Wallets (rebuilt on the Institutional page's system, design
  // QA 16 Dec 2026). English and Korean: there is no Japanese copy.
  '/venues',
  '/dspot',
] as const

export type MarketingPagePath = (typeof MARKETING_PAGE_PATHS)[number]

/**
 * The rebuilt pages (SPEC RB-06 to RB-19), which have a route file of their own
 * in every locale rather than going through the Korean and Japanese catch-alls.
 *
 * Each imports its own stylesheet. A route that can render any of them links
 * all of their stylesheets, as render-blocking CSS, on every page it renders:
 * about 90 KB compressed, a second over the SPEC RB-27 LCP budget on a phone.
 * `src/app/marketing/locale-routes.test.ts` checks the route files exist.
 */
export const REBUILT_PAGE_PATHS = [
  '/dperps',
  '/dspot',
  '/execution-services',
  '/agentic',
  '/institutional',
  '/overview',
  '/pos',
  '/governance',
  '/security-and-audits',
  '/faq',
  '/ecosystem',
  '/brand-assets',
  '/oip10-burn',
  '/venues',
] as const satisfies readonly MarketingPagePath[]

export type RebuiltPagePath = (typeof REBUILT_PAGE_PATHS)[number]
