/**
 * The rebuilt home's fixed data (SPEC RB-05): the names and logos in the proof
 * band, and where its links go. Copy is not here; it comes from the rebuild
 * catalog (`rb.home`).
 *
 * The names are the reference's and only the reference's: the spec forbids
 * adding exchange, partner or chain names, so this list is the whole set.
 */

export interface Venue {
  name: string
  src: string
  /** Logo height in px, the reference's `--h`. */
  height: number
  /** Followed by the "Perps" label. */
  perps?: boolean
  /** An icon plus the name as text, rather than a wordmark. */
  icon?: boolean
  /** Keeps its colours in dark mode (the reference's `r17-keep`). */
  keep?: boolean
}

const V = '/rebuild/home/venues'

/** "Built on Orbs", in the reference's order. */
export const VENUES: readonly Venue[] = [
  { name: 'QuickSwap', src: `${V}/quickswap.svg`, height: 30, perps: true },
  { name: 'THENA', src: `${V}/thena.svg`, height: 24, perps: true },
  { name: 'SpookySwap', src: `${V}/spookyswap.svg`, height: 28, perps: true },
  { name: 'TrebleSwap', src: `${V}/trebleswap.svg`, height: 24 },
  { name: 'Gryps', src: `${V}/gryps.svg`, height: 26 },
  { name: 'Atlantis', src: `${V}/atlantis.png`, height: 22 },
  { name: 'Carbon', src: `${V}/carbon.svg`, height: 24 },
  { name: 'SushiSwap', src: `${V}/sushiswap-on-light.png`, height: 22, keep: true },
  { name: 'PancakeSwap', src: `${V}/pancakeswap.svg`, height: 20 },
  { name: 'Kodiak', src: `${V}/kodiak.png`, height: 26, icon: true },
  { name: 'SwapX', src: `${V}/swapx.svg`, height: 24 },
]

const C = '/rebuild/home/chains'

/** "Perps live on", in the reference's order. */
export const CHAINS: readonly { name: string; src: string }[] = [
  { name: 'BNB Chain', src: `${C}/bnb.png` },
  { name: 'Polygon', src: `${C}/polygon.png` },
  { name: 'Base', src: `${C}/base.png` },
  { name: 'Arbitrum', src: `${C}/arbitrum.png` },
  { name: 'Robinhood Chain', src: `${C}/robinhood-chain.png` },
  { name: 'Sonic', src: `${C}/sonic.png` },
  { name: 'Sei', src: `${C}/sei.png` },
  { name: 'Monad', src: `${C}/monad.png` },
]

/** Docs paths, through `docsUrl` (never a docs host literal). */
export const HOME_DOCS = {
  perpsApi: '/dperps/api',
  spotQuickstart: '/quickstart/limit-order',
  /** The coding-agents band (the skill link is in the catalog string itself). */
  ai: '/ai',
  llms: '/llms.txt',
  perpsApiMd: '/dperps/api.md',
} as const

/**
 * Korean only: the positions table's first column reads "trading pair", not
 * the order type "market" the shared English string translates to. The
 * reference applies it after the catalogs (`source/_locale-overrides.json`),
 * so the catalog cannot carry it.
 */
export const KO_POSITIONS_MARKET = '거래쌍'

/** Site pages the home links to, through `localeHref`. */
export const HOME_ROUTES = {
  dperps: '/dperps/',
  dspot: '/dspot/',
  staking: '/pos/',
  overview: '/overview/',
  contact: '/contact/',
  faq: '/faq/',
} as const
