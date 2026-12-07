import type { NavLinkDef } from '@/app/components/rebuild/header/nav-model'

/**
 * The footer (SPEC RB-04), as data: five columns, the legal row and the social
 * row, in the reference's order. Labels are catalog keys in `rb.common` or, for
 * names that are the same in every language, the name itself; targets are
 * routes (localised by `localeHref`), docs paths (`docsUrl`) or full URLs.
 *
 * The reference links several pages on `www.orbs.com` (Contact, Blog, the
 * venues page, the legal pages). Those are this site, so they are routes here.
 */

/** The network's status page: the Network column's Status link and the status line in the legal row. */
export const NETWORK_STATUS_URL = 'https://status.orbs.network/'

export type FooterColumnDef = {
  key: 'products' | 'tools' | 'solutions' | 'network' | 'resources'
  /** The heading's catalog key. */
  heading: string
  links: NavLinkDef[]
}

export const FOOTER_COLUMNS: FooterColumnDef[] = [
  {
    key: 'products',
    heading: 'nav.products',
    links: [
      { label: { name: 'dPERPS' }, to: { route: '/dperps/' } },
      { label: { name: 'dSPOT' }, to: { route: '/dspot/' } },
      { label: { name: 'Execution Services' }, to: { route: '/execution-services/' } },
    ],
  },
  {
    key: 'tools',
    heading: 'footer.tools',
    links: [
      { label: { key: 'footer.startBuilding' }, to: { docs: '/' } },
      { label: { key: 'nav.playground' }, to: { href: 'https://swap.orbs.network/dev' } },
      { label: { name: 'Orbs Agentic' }, to: { route: '/agentic/' } },
      { label: { key: 'footer.audits' }, to: { route: '/security-and-audits/' } },
    ],
  },
  {
    key: 'solutions',
    heading: 'footer.solutions',
    links: [
      { label: { key: 'footer.forExchanges' }, to: { route: '/venues/' } },
      { label: { key: 'footer.forInstitutions' }, to: { route: '/institutional/' } },
      { label: { key: 'footer.forAiAgents' }, to: { route: '/agentic/' } },
    ],
  },
  {
    key: 'network',
    heading: 'nav.network',
    links: [
      { label: { key: 'nav.overview' }, to: { route: '/overview/' } },
      { label: { key: 'footer.proofOfStake' }, to: { route: '/pos/' } },
      // TODO(RB-13): `/governance/` once the page exists; it replaces this index.
      { label: { key: 'nav.governance' }, to: { route: '/governance-blog/' } },
      { label: { key: 'footer.burnTracker' }, to: { route: '/oip10-burn/' } },
      { label: { key: 'footer.status' }, to: { href: NETWORK_STATUS_URL } },
      { label: { name: 'GitHub' }, to: { href: 'https://github.com/orbs-network' } },
      { label: { key: 'nav.docs' }, to: { docs: '/network' } },
    ],
  },
  {
    key: 'resources',
    heading: 'nav.resources',
    links: [
      { label: { key: 'nav.contact' }, to: { route: '/contact/' } },
      { label: { key: 'nav.faq' }, to: { route: '/faq/' } },
      { label: { key: 'footer.blog' }, to: { route: '/blog/' } },
      { label: { key: 'nav.ecosystem' }, to: { route: '/ecosystem/' } },
      { label: { key: 'nav.media' }, to: { route: '/news/' } },
      { label: { key: 'footer.brandAssets' }, to: { route: '/brand-assets/' } },
    ],
  },
]

export const FOOTER_LEGAL: NavLinkDef[] = [
  { label: { key: 'footer.termsOfUse' }, to: { route: '/terms-of-use/' } },
  { label: { key: 'footer.cookies' }, to: { route: '/cookies/' } },
  { label: { key: 'footer.privacyPolicy' }, to: { route: '/privacy-policy/' } },
  { label: { key: 'footer.accessibility' }, to: { route: '/accessibility-declaration/' } },
]

export type SocialKey = 'x' | 'github' | 'telegram' | 'discord' | 'youtube' | 'snapshot'

/**
 * The social row. Names are brand nouns, identical in every language. The X and
 * Telegram destinations change per locale (`socialHrefForLocale`).
 */
export const FOOTER_SOCIALS: { key: SocialKey; name: string; href: string }[] = [
  { key: 'x', name: 'X', href: 'https://twitter.com/orbs_network' },
  { key: 'github', name: 'GitHub', href: 'https://github.com/orbs-network/' },
  { key: 'telegram', name: 'Telegram', href: 'https://t.me/OrbsNetwork' },
  { key: 'discord', name: 'Discord', href: 'https://discord.gg/sswGDYGBt5' },
  { key: 'youtube', name: 'YouTube', href: 'https://www.youtube.com/channel/UCfpV4z-MGxeiabFkht1LNPQ/featured' },
  { key: 'snapshot', name: 'Snapshot', href: 'https://snapshot.org/#/orbs-network.eth' },
]
