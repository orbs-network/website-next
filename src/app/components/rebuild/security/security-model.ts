/**
 * The rebuilt Security and audits page's fixed data (SPEC RB-14): where its
 * links go. Copy is not here; it comes from the rebuild catalog
 * (`rb.security-and-audits`). The audit reports and repositories are the ones
 * the reference and the page it replaces both link, unchanged.
 */

/** Site pages the page links to, through `localeHref`. */
export const SECURITY_ROUTES = {
  home: '/',
  overview: '/overview/',
  pos: '/pos/',
  contact: '/contact/',
} as const

/** The section ids the hero's "On this page" links jump to. */
export const JUMP_SECTIONS = ['spotAudits', 'earlierAudits', 'sources'] as const

/** "Network status", outside the site. */
export const NETWORK_STATUS = 'https://status.orbs.network/'

/** "Read the docs": the docs home, through `docsUrl` (never a docs host literal). */
export const SECURITY_DOCS = '/'

/**
 * One published report. `who` is the auditor's name where the catalog has no
 * string for the kicker (a name is the same in every language); otherwise the
 * kicker is catalog copy under `<section>.<id>.who`.
 */
export type Report = { id: string; href: string; who?: string }

/** The dSPOT audits, by AstraSec: the initial report, then the updated one. */
export const SPOT_AUDITS: readonly Report[] = [
  { id: 'initial', href: 'https://github.com/orbs-network/spot/blob/HEAD/Audit-AstraSec.pdf' },
  { id: 'updated', href: 'https://github.com/orbs-network/spot/blob/HEAD/Audit2-AstraSec.pdf' },
]

/** The earlier spot contracts' audits. */
export const EARLIER_AUDITS: readonly Report[] = [
  {
    id: 'peckShield',
    who: 'PeckShield',
    href: 'https://github.com/orbs-network/twap/blob/master/Audit-Report-PeckShield.pdf',
  },
  {
    id: 'rdAuditors',
    who: 'RD Auditors',
    href: 'https://github.com/orbs-network/twap/blob/master/Audit-Report-RDAuditors.pdf',
  },
]

/**
 * The source repositories. `meta` is the address the card shows (a name, not
 * copy); `who` is a product name except for the staking contracts, whose
 * kicker is catalog copy.
 */
export const SOURCES: readonly (Report & { meta: string })[] = [
  { id: 'spot', who: 'dSPOT', href: 'https://github.com/orbs-network/spot', meta: 'github.com/orbs-network/spot' },
  { id: 'network', who: 'Orbs L3', href: 'https://github.com/orbs-network', meta: 'github.com/orbs-network' },
  {
    id: 'contracts',
    href: 'https://github.com/orbs-network/orbs-ethereum-contracts-v2',
    meta: 'orbs-network/orbs-ethereum-contracts-v2',
  },
]

/** The fallback staking figures, in the static markup until `/api/network-stats/` answers (RB-22). */
export const STAKE_FALLBACK = 1.1e9
export const GUARDIANS_FALLBACK = '22'
