import type { Locale } from '@/i18n/locales'
import { findLocalePageMeta, marketingPath, type MarketingPageMeta } from './page-meta'
import { type MarketingPagePath, type RebuiltPagePath } from '@/content/pages'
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

export type MarketingPageEntry = MarketingPageMeta & { render: MarketingPageRenderer }

/** The marketing paths the Korean and Japanese catch-alls render. */
export type CatchAllPagePath = Exclude<MarketingPagePath, RebuiltPagePath>

/**
 * Which page renders at each marketing path, under `/ko/` and `/jp/`.
 *
 * The Japanese and Korean routes resolve through this rather than each having a
 * file per page: as thin route files these would be near-identical modules
 * that must each be remembered when a page changes. Here, adding a
 * translation is catalog entries plus one `AVAILABILITY` line, and nothing
 * under `src/app` changes at all.
 *
 * Except the rebuilt pages (`REBUILT_PAGE_PATHS`), which do have a file per
 * page in every locale. Everything imported here is in the catch-all's module
 * graph, and each rebuilt page imports its own stylesheet: listed here, every
 * Korean and Japanese page linked all thirteen as render-blocking CSS. The
 * pages left here share the global stylesheet. Do not add a page that imports
 * CSS; `locale-routes.test.ts` fails if a rebuilt one is imported.
 *
 * English keeps conventional per-page routes at the root (`app/(en)/dtwap`),
 * because English is the canonical structure and benefits from colocated
 * metadata and an app tree that shows what exists.
 *
 * Titles and descriptions are in `page-meta.ts`, not here: every route reads
 * those, and this file imports pages.
 *
 * Typed as `Record<CatchAllPagePath, ...>` so the build fails if a path is
 * added to `MARKETING_PAGE_PATHS` without a renderer or its own route, or vice
 * versa — the reserved-slug guard reads that list, and the two disagreeing
 * would mean a route that exists but is not reserved.
 */
const MARKETING_PAGES: Record<CatchAllPagePath, { render: MarketingPageRenderer }> = {
  '/tetra-orbs-staking-wallet-tutorial': {
    render: (locale) => <TetraArchivePage locale={locale} />,
  },
  '/challenge': {
    render: (locale) => <LegalPage path="/challenge" locale={locale} namespace="pages.challengeArchive" />,
  },
  '/dtwap': { render: (locale) => <DtwapPage locale={locale} /> },
  '/dlimit': { render: (locale) => <DlimitPage locale={locale} /> },
  '/dsltp': { render: (locale) => <DsltpPage locale={locale} /> },
  '/ai/skills': { render: (locale) => <AiSkillsPage locale={locale} /> },
  '/ai/skills/spot-advanced-swap-orders': {
    render: (locale) => <SpotOrdersPage locale={locale} />,
  },
  '/liquidity-hub': {
    render: (locale) => <LiquidityHubPage locale={locale} />,
  },

  // Legal pages share one renderer — they differ only in which document they
  // show. The namespace still differs per page, because each needs its own
  // title and description for `marketingMetadata`.
  '/privacy-policy': {
    render: (locale) => <LegalPage path="/privacy-policy" locale={locale} namespace="pages.privacyPolicy" />,
  },
  '/terms-of-use': {
    render: (locale) => <LegalPage path="/terms-of-use" locale={locale} namespace="pages.termsOfUse" />,
  },
  '/accessibility-declaration': {
    render: (locale) => (
      <LegalPage path="/accessibility-declaration" locale={locale} namespace="pages.accessibilityDeclaration" />
    ),
  },
  '/cookies': {
    render: (locale) => <LegalPage path="/cookies" locale={locale} namespace="pages.cookies" />,
  },
  '/liquidity-hub-terms-of-use': {
    render: (locale) => (
      <LegalPage path="/liquidity-hub-terms-of-use" locale={locale} namespace="pages.liquidityHubTerms" />
    ),
  },
  '/dtwap-dlimit-disclaimer': {
    render: (locale) => (
      <LegalPage path="/dtwap-dlimit-disclaimer" locale={locale} namespace="pages.dtwapDlimitDisclaimer" />
    ),
  },
  '/orbs-ecosystem-grant-program-terms-and-conditions': {
    render: (locale) => (
      <LegalPage
        path="/orbs-ecosystem-grant-program-terms-and-conditions"
        locale={locale}
        namespace="pages.grantProgramTerms"
      />
    ),
  },
  '/ORBS-NFT-CONTEST-OFFICIAL-RULES': {
    render: (locale) => (
      <LegalPage path="/ORBS-NFT-CONTEST-OFFICIAL-RULES" locale={locale} namespace="pages.nftContestRules" />
    ),
  },

  // The dTWAP and dLIMIT FAQ is still a markdown document (`content/faq`).
  '/dtwap-and-dlimit-faq': {
    render: (locale) => <FaqPage path="/dtwap-and-dlimit-faq" locale={locale} namespace="pages.dtwapDlimitFaq" />,
  },

  '/white-papers': {
    render: (locale) => <WhitePapersPage locale={locale} />,
  },
  '/smart-contracts': {
    render: (locale) => <SmartContractsPage locale={locale} />,
  },
  '/notifications': {
    render: (locale) => <NotificationsPage locale={locale} />,
  },
  '/contact': {
    render: (locale) => <ContactPage locale={locale} />,
  },
  '/ton-access': {
    render: (locale) => <TonAccessPage locale={locale} />,
  },
  '/ton-vote': {
    render: (locale) => <TonVotePage locale={locale} />,
  },
  '/venues': { render: (locale) => <VenuesPage locale={locale} /> },
}

/** The paths the catch-alls render. */
export const CATCH_ALL_PAGE_PATHS = Object.keys(MARKETING_PAGES) as CatchAllPagePath[]

const isCatchAllPath = (path: MarketingPagePath): path is CatchAllPagePath => Object.hasOwn(MARKETING_PAGES, path)

/**
 * The catch-all page at a path, with its metadata entry, if it exists in this
 * locale. The locale check is `findLocalePageMeta`'s, so a page cannot 404
 * while still emitting metadata, or vice versa.
 */
export function findLocaleMarketingPage(pathname: string, locale: Locale): MarketingPageEntry | undefined {
  const meta = findLocalePageMeta(pathname, locale)
  const path = marketingPath(pathname)

  return meta && path && isCatchAllPath(path) ? { ...meta, ...MARKETING_PAGES[path] } : undefined
}
