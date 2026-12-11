import type { Metadata } from 'next'
import { dperpsMetadata } from '@/app/components/rebuild/dperps/dperps-metadata'
import { dspotMetadata } from '@/app/components/rebuild/dspot/dspot-metadata'
import { esMetadata } from '@/app/components/rebuild/execution-services/es-metadata'
import { agenticMetadata } from '@/app/components/rebuild/agentic/agentic-metadata'
import { institutionalMetadata } from '@/app/components/rebuild/institutional/institutional-metadata'
import { overviewMetadata } from '@/app/components/rebuild/overview/overview-metadata'
import { posMetadata } from '@/app/components/rebuild/pos/pos-metadata'
import { governanceMetadata } from '@/app/components/rebuild/governance/governance-metadata'
import { securityMetadata } from '@/app/components/rebuild/security/security-metadata'
import { faqMetadata } from '@/app/components/rebuild/faq/faq-metadata'
import { ecosystemMetadata } from '@/app/components/rebuild/ecosystem/ecosystem-metadata'
import { brandAssetsMetadata } from '@/app/components/rebuild/brand-assets/brand-assets-metadata'
import { burnTrackerMetadata } from '@/app/components/rebuild/burn/burn-metadata'
import { localesFor } from '@/i18n/availability'
import type { Locale } from '@/i18n/locales'
import type { MarketingPagePath } from '@/content/pages'

export type MarketingPageMeta = {
  /**
   * Catalog namespace holding this page's copy, including its `meta.title` and
   * `meta.description`.
   *
   * Metadata lives in the catalog rather than on the route so that all three
   * locales get it from one place. When it was hardcoded on the English route,
   * `/jp/dtwap/` and `/ko/dtwap/` inherited the root layout's generic `Orbs`
   * title and "Bringing CeFi execution to DeFi" description — wrong on any
   * indexable translated page, and invisible unless you read the built HTML.
   */
  namespace: string
  /**
   * The page's own metadata, for the rebuilt pages (SPEC RB-06 on). Their
   * catalog titles carry markup and already include the brand, so the generic
   * `t('title')` plus the root `%s | Orbs` template would fail on the first and
   * repeat the second.
   */
  metadata?: (locale: Locale) => Promise<Metadata>
}

/**
 * What each marketing page says about itself, apart from the page itself.
 *
 * Kept out of `registry.tsx`, and free of component imports, because every
 * marketing route's `generateMetadata` reads it. While it lived beside the
 * renderers, each route's module graph held every marketing page, and with
 * them every page's stylesheet: a rebuilt page loaded the CSS of all thirteen
 * as render-blocking, about 90 KB compressed, and missed the SPEC RB-27 LCP
 * budget by a second on a phone. Import a page component here and that comes
 * back; `page-meta.test.ts` fails if one is.
 *
 * Typed as `Record<MarketingPagePath, ...>` so a path cannot be added to
 * `MARKETING_PAGE_PATHS` without saying where its title comes from.
 */
const MARKETING_PAGE_META: Record<MarketingPagePath, MarketingPageMeta> = {
  '/tetra-orbs-staking-wallet-tutorial': { namespace: 'pages.tetraArchive' },
  '/challenge': { namespace: 'pages.challengeArchive' },
  '/dtwap': { namespace: 'pages.dtwap' },
  '/dlimit': { namespace: 'pages.dlimit' },
  '/dsltp': { namespace: 'pages.dsltp' },
  '/agentic': { namespace: 'rb.agentic', metadata: agenticMetadata },
  '/ai/skills': { namespace: 'pages.aiSkills' },
  '/ai/skills/spot-advanced-swap-orders': { namespace: 'pages.spotOrders' },
  '/institutional': { namespace: 'rb.institutional', metadata: institutionalMetadata },
  '/liquidity-hub': { namespace: 'pages.liquidityHub' },
  '/dperps': { namespace: 'rb.dperps', metadata: dperpsMetadata },
  // Legal pages share one renderer, but each needs its own title and description.
  '/privacy-policy': { namespace: 'pages.privacyPolicy' },
  '/terms-of-use': { namespace: 'pages.termsOfUse' },
  '/accessibility-declaration': { namespace: 'pages.accessibilityDeclaration' },
  '/cookies': { namespace: 'pages.cookies' },
  '/liquidity-hub-terms-of-use': { namespace: 'pages.liquidityHubTerms' },
  '/dtwap-dlimit-disclaimer': { namespace: 'pages.dtwapDlimitDisclaimer' },
  '/orbs-ecosystem-grant-program-terms-and-conditions': { namespace: 'pages.grantProgramTerms' },
  '/ORBS-NFT-CONTEST-OFFICIAL-RULES': { namespace: 'pages.nftContestRules' },
  '/faq': { namespace: 'rb.faq', metadata: faqMetadata },
  '/dtwap-and-dlimit-faq': { namespace: 'pages.dtwapDlimitFaq' },
  '/white-papers': { namespace: 'pages.whitePapers' },
  '/overview': { namespace: 'rb.overview', metadata: overviewMetadata },
  '/ecosystem': { namespace: 'rb.ecosystem', metadata: ecosystemMetadata },
  '/execution-services': { namespace: 'rb.execution-services', metadata: esMetadata },
  '/pos': { namespace: 'rb.pos', metadata: posMetadata },
  '/governance': { namespace: 'rb.governance', metadata: governanceMetadata },
  '/smart-contracts': { namespace: 'pages.smartContracts' },
  '/notifications': { namespace: 'pages.notifications' },
  '/brand-assets': { namespace: 'rb.brand-assets', metadata: brandAssetsMetadata },
  '/oip10-burn': { namespace: 'rb.oip10-burn', metadata: burnTrackerMetadata },
  '/contact': { namespace: 'pages.contact' },
  '/ton-access': { namespace: 'pages.tonAccess' },
  '/ton-vote': { namespace: 'pages.tonVote' },
  '/dspot': { namespace: 'rb.dspot', metadata: dspotMetadata },
  '/venues': { namespace: 'pages.venues' },
  '/security-and-audits': { namespace: 'rb.security-and-audits', metadata: securityMetadata },
}

/**
 * The marketing path a pathname names, or `undefined`.
 *
 * Accepts the path with or without a trailing slash: it is rebuilt from a
 * catch-all's segments, which never carry one, while `AVAILABILITY` keys and
 * `MARKETING_PAGE_PATHS` are written without one.
 */
export function marketingPath(pathname: string): MarketingPagePath | undefined {
  const normalized = pathname !== '/' && pathname.endsWith('/') ? pathname.slice(0, -1) : pathname

  return Object.hasOwn(MARKETING_PAGE_META, normalized) ? (normalized as MarketingPagePath) : undefined
}

/**
 * A page's metadata entry, but only if the page exists in this locale.
 *
 * `generateStaticParams` already omits locales a page is not available in, but
 * that only decides what gets prerendered — `dynamicParams` defaults to true,
 * so a direct request to `/jp/<english-only-page>/` still reaches the route. A
 * bare lookup succeeds there and renders the English page inside a `lang="ja"`
 * document, indexable, with no locale fallback: precisely what the
 * availability map exists to prevent. It would arrive silently, the first
 * time a page is English-only, which is the documented default for any path
 * with no `AVAILABILITY` entry.
 *
 * Both the renderer (`registry.tsx`) and `marketingMetadata` go through this,
 * so a page cannot 404 while still emitting metadata, or vice versa.
 */
export function findLocalePageMeta(pathname: string, locale: Locale): MarketingPageMeta | undefined {
  const path = marketingPath(pathname)

  if (!path || !localesFor(path).includes(locale)) {
    return undefined
  }

  return MARKETING_PAGE_META[path]
}
