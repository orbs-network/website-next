import { splitLocale } from '@/i18n/locales'

/**
 * The header's menus (SPEC RB-03), as data: which entries, in which order,
 * going where. Labels are catalog keys in `rb.common` (copy owned by Orbs) or,
 * for product names that are the same in every language, the name itself.
 *
 * The desktop dropdowns and the mobile panel render the same list, so a link
 * added here appears in both or in neither.
 */

export type NavTarget = { route: string } | { docs: string } | { href: string }

export type NavLinkDef = {
  /** A catalog key under `rb.common`, or a name that is not translated. */
  label: { key: string } | { name: string }
  to: NavTarget
  /** The copy already carries the external-link arrow (`nav.networkStatus`). */
  arrowInCopy?: true
}

export type NavGroupDef = { key: 'products' | 'builders' | 'network' | 'resources'; links: NavLinkDef[] }

export const NAV_GROUPS: NavGroupDef[] = [
  {
    key: 'products',
    links: [
      { label: { name: 'dPERPS' }, to: { route: '/dperps/' } },
      { label: { name: 'dSPOT' }, to: { route: '/dspot/' } },
      { label: { name: 'Execution Services' }, to: { route: '/execution-services/' } },
      { label: { name: 'Orbs Agentic' }, to: { route: '/agentic/' } },
      { label: { key: 'nav.institutional' }, to: { route: '/institutional/' } },
    ],
  },
  {
    key: 'builders',
    links: [
      { label: { key: 'nav.docs' }, to: { docs: '/' } },
      { label: { name: 'Perps API' }, to: { docs: '/dperps/api' } },
      { label: { key: 'nav.dspotSdk' }, to: { docs: '/quickstart/limit-order' } },
      { label: { key: 'nav.buildWithAi' }, to: { docs: '/ai' } },
      { label: { key: 'nav.playground' }, to: { href: 'https://swap.orbs.network/dev?tab=twap' } },
      { label: { name: 'GitHub' }, to: { href: 'https://github.com/orbs-network' } },
    ],
  },
  {
    key: 'network',
    links: [
      { label: { key: 'nav.overview' }, to: { route: '/overview/' } },
      { label: { key: 'nav.securityAndAudits' }, to: { route: '/security-and-audits/' } },
      { label: { key: 'nav.networkStatus' }, to: { href: 'https://status.orbs.network/' }, arrowInCopy: true },
      { label: { key: 'nav.proofOfStake' }, to: { route: '/pos/' } },
      // TODO(RB-13): `/governance/` once the page exists; it replaces this index.
      { label: { key: 'nav.governance' }, to: { route: '/governance-blog/' } },
      { label: { key: 'nav.burnTracker' }, to: { route: '/oip10-burn/' } },
    ],
  },
  {
    key: 'resources',
    links: [
      { label: { key: 'nav.newsroom' }, to: { route: '/blog/' } },
      { label: { key: 'nav.media' }, to: { route: '/news/' } },
      { label: { key: 'nav.brandAssets' }, to: { route: '/brand-assets/' } },
      { label: { key: 'nav.faq' }, to: { route: '/faq/' } },
      { label: { key: 'nav.contact' }, to: { route: '/contact/' } },
    ],
  },
]

export const ECOSYSTEM: NavLinkDef = { label: { key: 'nav.ecosystem' }, to: { route: '/ecosystem/' } }

/** A path without its locale prefix or trailing slash, so `/ko/dperps/` and `/dperps` compare equal. */
export function pageKey(pathname: string): string {
  const path = splitLocale(pathname.split(/[?#]/)[0]).pathname
  return path.length > 1 ? path.replace(/\/+$/, '') : '/'
}

/**
 * Whether a menu link is the page being read. Compared without the locale, so
 * a Korean reader on `/ko/dperps/` sees dPERPS marked, and so does a Korean
 * reader on an English-only page reached from the Korean menu.
 */
export function isCurrentPage(pathname: string, match: string | undefined): boolean {
  return match !== undefined && pageKey(pathname) === match
}
