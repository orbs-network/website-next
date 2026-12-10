import type { Metadata } from 'next'
import { RebuildDperps } from '@/app/components/rebuild/dperps/rebuild-dperps'
import { dperpsMetadata } from '@/app/components/rebuild/dperps/dperps-metadata'
import { RebuildDspot } from '@/app/components/rebuild/dspot/rebuild-dspot'
import { dspotMetadata } from '@/app/components/rebuild/dspot/dspot-metadata'
import { RebuildExecutionServices } from '@/app/components/rebuild/execution-services/rebuild-execution-services'
import { esMetadata } from '@/app/components/rebuild/execution-services/es-metadata'
import { RebuildAgentic } from '@/app/components/rebuild/agentic/rebuild-agentic'
import { agenticMetadata } from '@/app/components/rebuild/agentic/agentic-metadata'
import { RebuildInstitutional } from '@/app/components/rebuild/institutional/rebuild-institutional'
import { institutionalMetadata } from '@/app/components/rebuild/institutional/institutional-metadata'
import { RebuildOverview } from '@/app/components/rebuild/overview/rebuild-overview'
import { overviewMetadata } from '@/app/components/rebuild/overview/overview-metadata'
import { RebuildPos } from '@/app/components/rebuild/pos/rebuild-pos'
import { posMetadata } from '@/app/components/rebuild/pos/pos-metadata'
import { RebuildGovernance } from '@/app/components/rebuild/governance/rebuild-governance'
import { governanceMetadata } from '@/app/components/rebuild/governance/governance-metadata'
import { RebuildSecurity } from '@/app/components/rebuild/security/rebuild-security'
import { securityMetadata } from '@/app/components/rebuild/security/security-metadata'
import { RebuildFaqPage } from '@/app/components/rebuild/faq/rebuild-faq-page'
import { faqMetadata } from '@/app/components/rebuild/faq/faq-metadata'
import { RebuildEcosystem } from '@/app/components/rebuild/ecosystem/rebuild-ecosystem'
import { ecosystemMetadata } from '@/app/components/rebuild/ecosystem/ecosystem-metadata'
import { RebuildBrandAssets } from '@/app/components/rebuild/brand-assets/rebuild-brand-assets'
import { brandAssetsMetadata } from '@/app/components/rebuild/brand-assets/brand-assets-metadata'
import { RebuildBurnTracker } from '@/app/components/rebuild/burn/rebuild-burn-tracker'
import { burnTrackerMetadata } from '@/app/components/rebuild/burn/burn-metadata'
import { localesFor } from '@/i18n/availability'
import type { Locale } from '@/i18n/locales'
import { MARKETING_PAGE_PATHS, type MarketingPagePath } from '@/content/pages'
import { AiSkillsPage } from './ai-skills'
import { FaqPage } from './faq'
import { LegalPage } from './legal'
import { ContactPage } from './contact'
import { TonAccessPage } from './ton-access'
import { TonVotePage } from './ton-vote'
import { NotificationsPage } from './notifications'
import { SmartContractsPage } from './smart-contracts'
import { WhitePapersPage } from './white-papers'
import { DlimitPage } from './dlimit'
import { DsltpPage } from './dsltp'
import { LiquidityHubPage } from './liquidity-hub'
import { SpotOrdersPage } from './spot-orders'
import { DtwapPage } from './dtwap'
import { VenuesPage } from './venues'
import { TetraArchivePage } from './tetra-archive'

/**
 * Renders a page for a locale.
 *
 * A render function rather than a component reference. Storing components and
 * instantiating the looked-up value as JSX trips `react-hooks/static-components`
 * — the compiler cannot distinguish a registry lookup from a component defined
 * inline during render, and it is right to be suspicious of the latter. Holding
 * the JSX here keeps every component statically referenced at module scope.
 */
type MarketingPageRenderer = (locale: Locale) => React.ReactNode

export type MarketingPageEntry = {
  render: MarketingPageRenderer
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
 * Which page renders at each marketing path.
 *
 * The Japanese and Korean routes resolve through this rather than each having a
 * file per page. At parity that is 44 locale variants; as thin route files they
 * would be 44 near-identical modules that must each be remembered when a page
 * changes. Here, adding a translation is catalog entries plus one
 * `AVAILABILITY` line, and nothing under `src/app` changes at all.
 *
 * English keeps conventional per-page routes at the root (`app/(en)/dtwap`),
 * because English is the canonical structure and benefits from colocated
 * metadata and an app tree that shows what exists.
 *
 * Typed as `Record<MarketingPagePath, ...>` so the build fails if a path is
 * added to `MARKETING_PAGE_PATHS` without a renderer, or vice versa — the
 * reserved-slug guard reads that list, and the two disagreeing would mean a
 * route that exists but is not reserved.
 */
const MARKETING_PAGES: Record<MarketingPagePath, MarketingPageEntry> = {
  '/tetra-orbs-staking-wallet-tutorial': {
    render: (locale) => <TetraArchivePage locale={locale} />,
    namespace: 'pages.tetraArchive',
  },
  '/challenge': {
    render: (locale) => <LegalPage path="/challenge" locale={locale} namespace="pages.challengeArchive" />,
    namespace: 'pages.challengeArchive',
  },
  '/dtwap': { render: (locale) => <DtwapPage locale={locale} />, namespace: 'pages.dtwap' },
  '/dlimit': { render: (locale) => <DlimitPage locale={locale} />, namespace: 'pages.dlimit' },
  '/dsltp': { render: (locale) => <DsltpPage locale={locale} />, namespace: 'pages.dsltp' },
  '/agentic': {
    render: (locale) => <RebuildAgentic locale={locale} />,
    namespace: 'rb.agentic',
    metadata: agenticMetadata,
  },
  '/ai/skills': { render: (locale) => <AiSkillsPage locale={locale} />, namespace: 'pages.aiSkills' },
  '/ai/skills/spot-advanced-swap-orders': {
    render: (locale) => <SpotOrdersPage locale={locale} />,
    namespace: 'pages.spotOrders',
  },
  '/institutional': {
    render: (locale) => <RebuildInstitutional locale={locale} />,
    namespace: 'rb.institutional',
    metadata: institutionalMetadata,
  },
  '/liquidity-hub': {
    render: (locale) => <LiquidityHubPage locale={locale} />,
    namespace: 'pages.liquidityHub',
  },
  '/dperps': {
    render: (locale) => <RebuildDperps locale={locale} />,
    namespace: 'rb.dperps',
    metadata: dperpsMetadata,
  },

  // Legal pages share one renderer — they differ only in which document they
  // show. The namespace still differs per page, because each needs its own
  // title and description for `marketingMetadata`.
  '/privacy-policy': {
    render: (locale) => <LegalPage path="/privacy-policy" locale={locale} namespace="pages.privacyPolicy" />,
    namespace: 'pages.privacyPolicy',
  },
  '/terms-of-use': {
    render: (locale) => <LegalPage path="/terms-of-use" locale={locale} namespace="pages.termsOfUse" />,
    namespace: 'pages.termsOfUse',
  },
  '/accessibility-declaration': {
    render: (locale) => (
      <LegalPage path="/accessibility-declaration" locale={locale} namespace="pages.accessibilityDeclaration" />
    ),
    namespace: 'pages.accessibilityDeclaration',
  },
  '/cookies': {
    render: (locale) => <LegalPage path="/cookies" locale={locale} namespace="pages.cookies" />,
    namespace: 'pages.cookies',
  },
  '/liquidity-hub-terms-of-use': {
    render: (locale) => (
      <LegalPage path="/liquidity-hub-terms-of-use" locale={locale} namespace="pages.liquidityHubTerms" />
    ),
    namespace: 'pages.liquidityHubTerms',
  },
  '/dtwap-dlimit-disclaimer': {
    render: (locale) => (
      <LegalPage path="/dtwap-dlimit-disclaimer" locale={locale} namespace="pages.dtwapDlimitDisclaimer" />
    ),
    namespace: 'pages.dtwapDlimitDisclaimer',
  },
  '/orbs-ecosystem-grant-program-terms-and-conditions': {
    render: (locale) => (
      <LegalPage
        path="/orbs-ecosystem-grant-program-terms-and-conditions"
        locale={locale}
        namespace="pages.grantProgramTerms"
      />
    ),
    namespace: 'pages.grantProgramTerms',
  },
  '/ORBS-NFT-CONTEST-OFFICIAL-RULES': {
    render: (locale) => (
      <LegalPage path="/ORBS-NFT-CONTEST-OFFICIAL-RULES" locale={locale} namespace="pages.nftContestRules" />
    ),
    namespace: 'pages.nftContestRules',
  },

  '/faq': {
    render: (locale) => <RebuildFaqPage locale={locale} />,
    namespace: 'rb.faq',
    metadata: faqMetadata,
  },
  // The dTWAP and dLIMIT FAQ is still a markdown document (`content/faq`).
  '/dtwap-and-dlimit-faq': {
    render: (locale) => <FaqPage path="/dtwap-and-dlimit-faq" locale={locale} namespace="pages.dtwapDlimitFaq" />,
    namespace: 'pages.dtwapDlimitFaq',
  },

  '/white-papers': {
    render: (locale) => <WhitePapersPage locale={locale} />,
    namespace: 'pages.whitePapers',
  },
  '/overview': {
    render: (locale) => <RebuildOverview locale={locale} />,
    namespace: 'rb.overview',
    metadata: overviewMetadata,
  },
  '/ecosystem': {
    render: (locale) => <RebuildEcosystem locale={locale} />,
    namespace: 'rb.ecosystem',
    metadata: ecosystemMetadata,
  },
  '/execution-services': {
    render: (locale) => <RebuildExecutionServices locale={locale} />,
    namespace: 'rb.execution-services',
    metadata: esMetadata,
  },
  '/pos': {
    render: (locale) => <RebuildPos locale={locale} />,
    namespace: 'rb.pos',
    metadata: posMetadata,
  },
  '/governance': {
    render: (locale) => <RebuildGovernance locale={locale} />,
    namespace: 'rb.governance',
    metadata: governanceMetadata,
  },
  '/smart-contracts': {
    render: (locale) => <SmartContractsPage locale={locale} />,
    namespace: 'pages.smartContracts',
  },
  '/notifications': {
    render: (locale) => <NotificationsPage locale={locale} />,
    namespace: 'pages.notifications',
  },
  '/brand-assets': {
    render: (locale) => <RebuildBrandAssets locale={locale} />,
    namespace: 'rb.brand-assets',
    metadata: brandAssetsMetadata,
  },
  '/oip10-burn': {
    render: (locale) => <RebuildBurnTracker locale={locale} />,
    namespace: 'rb.oip10-burn',
    metadata: burnTrackerMetadata,
  },
  '/contact': {
    render: (locale) => <ContactPage locale={locale} />,
    namespace: 'pages.contact',
  },
  '/ton-access': {
    render: (locale) => <TonAccessPage locale={locale} />,
    namespace: 'pages.tonAccess',
  },
  '/ton-vote': {
    render: (locale) => <TonVotePage locale={locale} />,
    namespace: 'pages.tonVote',
  },
  '/dspot': {
    render: (locale) => <RebuildDspot locale={locale} />,
    namespace: 'rb.dspot',
    metadata: dspotMetadata,
  },
  '/venues': { render: (locale) => <VenuesPage locale={locale} />, namespace: 'pages.venues' },
  '/security-and-audits': {
    render: (locale) => <RebuildSecurity locale={locale} />,
    namespace: 'rb.security-and-audits',
    metadata: securityMetadata,
  },
}

/**
 * Resolve a locale-independent path to its registry entry, or `undefined`.
 *
 * Accepts the path with or without a trailing slash: it is rebuilt from a
 * catch-all's segments, which never carry one, while `AVAILABILITY` keys and
 * `MARKETING_PAGE_PATHS` are written without one.
 */
export function findMarketingPage(pathname: string): MarketingPageEntry | undefined {
  const normalized = pathname !== '/' && pathname.endsWith('/') ? pathname.slice(0, -1) : pathname

  return MARKETING_PAGES[normalized as MarketingPagePath]
}

/**
 * The same lookup, but only if the page exists in this locale.
 *
 * `generateStaticParams` already omits locales a page is not available in, but
 * that only decides what gets prerendered — `dynamicParams` defaults to true,
 * so a direct request to `/jp/<english-only-page>/` still reaches the route. A
 * bare registry lookup succeeds there and renders the English page inside a
 * `lang="ja"` document, indexable, with no locale fallback: precisely what the
 * availability map exists to prevent.
 *
 * It does not bite today, because `/dtwap` is available in all three locales.
 * It bites the first time a page is English-only — which is the documented
 * default for any path with no `AVAILABILITY` entry, so it would arrive
 * silently.
 *
 * Both the renderer and `marketingMetadata` go through this, so a page cannot
 * 404 while still emitting metadata, or vice versa.
 */
export function findLocaleMarketingPage(pathname: string, locale: Locale): MarketingPageEntry | undefined {
  const entry = findMarketingPage(pathname)

  if (!entry || !localesFor(pathname).includes(locale)) {
    return undefined
  }

  return entry
}

export { MARKETING_PAGE_PATHS }
