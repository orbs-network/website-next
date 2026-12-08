/**
 * The rebuilt Agentic page's fixed data (SPEC RB-09): where its links go, the
 * names and logos it shows, and the terminal session's timeline. Copy is not
 * here; it comes from the rebuild catalog (`rb.agentic`).
 *
 * The names are the reference's and only the reference's: the spec forbids
 * adding exchange, partner or chain names, so these lists are the whole set.
 */

/** Docs paths, through `docsUrl` (never a docs host literal). */
export const AGENTIC_DOCS = {
  ai: '/ai',
  skill: '/ai/skill',
  mcp: '/ai/mcp',
} as const

/** Site pages the page links to, through `localeHref`. */
export const AGENTIC_ROUTES = {
  home: '/',
  /** "Get started": the agent skill's own page on this site. */
  skill: '/ai/skills/spot-advanced-swap-orders/',
  contact: '/contact/',
} as const

/** The agent skill's source, outside the site. */
export const SKILL_GITHUB = 'https://github.com/orbs-network/spot/tree/master/skill'

/**
 * Korean only: the verification flow's second step is "Orbs Agentic 도구",
 * where English and Japanese keep "Orbs Agentic tool". The reference applies
 * it after the catalogs (`source/_locale-overrides.json`); the catalog does
 * not hold the label at all.
 */
export const TOOL_WHO = { en: 'Orbs Agentic tool', ko: 'Orbs Agentic 도구' } as const

/** The chains agents can trade on, in the reference's order. */
export const AGENTIC_CHAINS: readonly { name: string; src: string }[] = [
  { name: 'Ethereum', src: '/rebuild/agentic/chains/ethereum.png' },
  { name: 'BNB Chain', src: '/rebuild/home/chains/bnb.png' },
  { name: 'Polygon', src: '/rebuild/home/chains/polygon.png' },
  { name: 'Avalanche', src: '/rebuild/agentic/chains/avalanche.png' },
  { name: 'Arbitrum', src: '/rebuild/home/chains/arbitrum.png' },
  { name: 'Base', src: '/rebuild/home/chains/base.png' },
  { name: 'Linea', src: '/rebuild/agentic/chains/linea.png' },
  { name: 'Sonic', src: '/rebuild/home/chains/sonic.png' },
]

/** A venue wordmark: one logo for the light theme, one for the dark. */
export interface AgenticVenue {
  name: string
  light: string
  dark: string
  /** Logo height in px, the reference's `--h`. */
  height: number
}

/** The integrations under "Powered by the Orbs Network", in the reference's order. */
export const AGENTIC_VENUES: readonly AgenticVenue[] = [
  {
    name: 'PancakeSwap',
    light: '/rebuild/agentic/venues/pancakeswap-on-light.svg',
    dark: '/rebuild/home/venues/pancakeswap.svg',
    height: 20,
  },
  {
    name: 'SushiSwap',
    light: '/rebuild/home/venues/sushiswap-on-light.png',
    dark: '/rebuild/agentic/venues/sushiswap.png',
    height: 22,
  },
  {
    name: 'THENA',
    light: '/rebuild/agentic/venues/thena-on-light.svg',
    dark: '/rebuild/home/venues/thena.svg',
    height: 24,
  },
  {
    name: 'QuickSwap',
    light: '/rebuild/agentic/venues/quickswap-on-light.svg',
    dark: '/rebuild/home/venues/quickswap.svg',
    height: 30,
  },
  {
    name: 'SpookySwap',
    light: '/rebuild/agentic/venues/spookyswap-on-light.svg',
    dark: '/rebuild/home/venues/spookyswap.svg',
    height: 28,
  },
]

/** The staked-ORBS figure before the live value arrives: 1.1B (11億 in Japanese). */
export const STAKE_FALLBACK = 1.1e9
/** The elected Guardians figure before the live value arrives. */
export const GUARDIANS_FALLBACK = '22'
