/**
 * The rebuilt Institutional page's fixed data (SPEC RB-10): where its links
 * go and the names and logos it shows. Copy is not here; it comes from the
 * rebuild catalog (`rb.institutional`).
 *
 * The names are the reference's and only the reference's: the spec forbids
 * adding exchange, partner or custody names, so these lists are the whole set.
 */

/** Site pages the page links to, through `localeHref`. */
export const INSTITUTIONAL_ROUTES = {
  home: '/',
  contact: '/contact/',
  security: '/security-and-audits/',
} as const

/** The four product cards' guides, through `docsUrl` (never a docs host literal). */
export const INSTITUTIONAL_DOCS = {
  twap: '/dspot/twap',
  limit: '/dspot/limit-orders',
  sltp: '/dspot/stop-loss-take-profit',
  swap: '/dspot/swap-aggregator',
} as const

/** "View on GitHub", outside the site. */
export const ORBS_GITHUB = 'https://github.com/orbs-network'

/** A venue wordmark: one logo for the light theme, one for the dark. */
export interface InstitutionalVenue {
  name: string
  light: string
  dark: string
  /** Logo height in px, the reference's `--h`. */
  height: number
  /** The light logo is drawn in white and darkened by the CSS (the reference's `.mw`). */
  mono?: boolean
}

/** "Integrated by leading venues, including", in the reference's order. */
export const INSTITUTIONAL_VENUES: readonly InstitutionalVenue[] = [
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
    name: 'QuickSwap',
    light: '/rebuild/agentic/venues/quickswap-on-light.svg',
    dark: '/rebuild/home/venues/quickswap.svg',
    height: 30,
  },
  {
    name: 'Blackhole',
    light: '/rebuild/institutional/venues/blackhole.png',
    dark: '/rebuild/institutional/venues/blackhole.png',
    height: 14,
    mono: true,
  },
  {
    name: 'THENA',
    light: '/rebuild/agentic/venues/thena-on-light.svg',
    dark: '/rebuild/home/venues/thena.svg',
    height: 24,
  },
]

/** The signers named in the stack's second layer: chips, the same in every language. */
export const INSTITUTIONAL_SIGNERS = ['Ledger', 'Safe', 'Fireblocks', 'Copper', 'BitGo'] as const

/**
 * The cumulative volume figure. Japanese writes dollar figures as 億ドル
 * (`$14B+` becomes `140億ドル以上`); the reference applies that after the
 * catalogs (`source/_locale-overrides.json`, `number_formats`), and the
 * catalog does not hold the figure at all.
 */
export const VOLUME_FIGURE = { en: '$14B+', ja: '140億ドル以上' } as const

/** The execution flow's progress: slices filled of the order's total, as the reference shows it. */
export const FLOW_FILLED = 5
export const FLOW_SLICES = 24
