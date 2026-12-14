import {
  INTEGRATION_CHAINS,
  INTEGRATION_PARTNERS,
  PERPS_INTEGRATIONS,
  SPOT_INTEGRATIONS,
  SLTP_INTEGRATIONS,
  type IntegrationLogo,
  type IntegrationPartnerId,
  type IntegrationChainId,
} from '@/content/shared/integrations'

/**
 * The page's filters, after "All": dSPOT and dPERPS venues, liquidity sources
 * (the solvers that quote for the Swap Aggregator), tools and integrations,
 * and chains.
 */
export type EcosystemFilter = 'all' | 'dspot' | 'dperps' | 'liquidity' | 'tools' | 'chains'
export type EcosystemCategory = Exclude<EcosystemFilter, 'all'>
/**
 * The parts of dSPOT a venue runs, shown as chips beside its dSPOT chip. Not
 * products or filters of their own: dSPOT is the Swap Aggregator, dLIMIT,
 * dTWAP and dSLTP together.
 */
export type DspotFeature = 'swapAggregator' | 'dlimit' | 'dtwap' | 'dsltp'
export type EcosystemCard = {
  id: string
  name: string
  /** Where the card links: the project's X profile, or its site; absent where it links nowhere (DragonSwap, DEC-5). */
  xUrl?: string
  /** A square mark, shown on a light tile in both themes (SPEC RB-15). */
  logo: IntegrationLogo
  categories: readonly EcosystemCategory[]
  /** dSPOT venues only: the dSPOT features it runs, in `DSPOT_FEATURES` order. */
  features?: readonly DspotFeature[]
  /** A line under the name, as a catalog key under `card.`: TradingView's required attribution. */
  noteKey?: string
}

/**
 * Which venues run each dSPOT feature. dSLTP comes from the partners'
 * `stopLossTakeProfit` chains; the repo holds no per-venue source for the
 * Swap Aggregator, dLIMIT or dTWAP yet, so those list nobody until Orbs
 * confirms them rather than claiming every feature for every venue.
 */
const FEATURE_VENUES: Record<DspotFeature, readonly IntegrationPartnerId[]> = {
  swapAggregator: [],
  dlimit: [],
  dtwap: [],
  dsltp: SLTP_INTEGRATIONS,
}
export const DSPOT_FEATURES = Object.keys(FEATURE_VENUES) as DspotFeature[]

/** Publication inventory stays in integrations.ts; this adds presentation and social destinations. */
const PARTNER_BRANDING: Record<IntegrationPartnerId, Pick<EcosystemCard, 'logo' | 'xUrl'>> = {
  pancakeswap: {
    logo: { src: '/marketing/ecosystem/cards/pancakeswap-colour.png', width: 256, height: 256 },
    xUrl: 'https://x.com/PancakeSwap',
  },
  sushiswap: {
    logo: { src: '/marketing/ecosystem/cards/sushiswap-colour.png', width: 180, height: 180 },
    xUrl: 'https://x.com/SushiSwap',
  },
  thena: {
    logo: { src: '/marketing/ecosystem/cards/thena-colour.png', width: 180, height: 180 },
    xUrl: 'https://x.com/thenafi_',
  },
  quickswap: {
    logo: { src: '/marketing/ecosystem/cards/quickswap-colour.png', width: 60, height: 60 },
    xUrl: 'https://x.com/QuickswapDEX',
  },
  spookyswap: {
    logo: { src: '/marketing/ecosystem/cards/spookyswap-colour.svg', width: 31, height: 31 },
    xUrl: 'https://x.com/Spookyswap',
  },
  swapx: {
    logo: { src: '/marketing/ecosystem/cards/swapx-colour.svg', width: 16, height: 16 },
    xUrl: 'https://x.com/SwapXfi',
  },
  carbon: {
    logo: { src: '/marketing/ecosystem/marks/carbon-mark-on-light.svg', width: 34, height: 32 },
    xUrl: 'https://x.com/CarbonTerminal',
  },
  trebleswap: {
    logo: { src: '/marketing/ecosystem/cards/trebleswap.webp', width: 250, height: 250 },
    xUrl: 'https://x.com/TrebleSwap',
  },
  gryps: {
    logo: { src: '/marketing/ecosystem/marks/gryps-mark-on-light.svg', width: 37, height: 37 },
    xUrl: 'https://x.com/gryps_finance',
  },
  atlantis: {
    logo: { src: '/marketing/ecosystem/cards/atlantis.png', width: 192, height: 192 },
    xUrl: 'https://x.com/atlantisdex_xyz',
  },
  lynex: {
    logo: { src: '/marketing/ecosystem/cards/lynex.png', width: 32, height: 32 },
    xUrl: 'https://x.com/LynexFi',
  },
  ramses: {
    logo: { src: '/marketing/ecosystem/cards/ramses.png', width: 167, height: 192 },
    xUrl: 'https://x.com/RamsesExchange',
  },
  kodiak: {
    logo: { src: '/marketing/ecosystem/cards/kodiak.svg', width: 47, height: 30 },
    xUrl: 'https://x.com/KodiakFi',
  },
  // No link: the profile the reference points at is not DragonSwap's (DEC-5).
  dragonswap: {
    logo: { src: '/marketing/ecosystem/cards/dragonswap.png', width: 48, height: 48 },
  },
  sparkdex: {
    logo: { src: '/marketing/ecosystem/cards/sparkdex.svg', width: 28, height: 28 },
    xUrl: 'https://x.com/SparkDexAI',
  },
  shadow: {
    logo: { src: '/marketing/ecosystem/cards/shadow.svg', width: 215, height: 232 },
    xUrl: 'https://x.com/ShadowOnSonic',
  },
  blackhole: {
    logo: { src: '/marketing/ecosystem/cards/blackhole.png', width: 256, height: 256 },
    xUrl: 'https://x.com/BlackHoleDEX',
  },
  ring: {
    logo: { src: '/marketing/ecosystem/cards/ring.svg', width: 87, height: 87 },
    xUrl: 'https://x.com/ProtocolRing',
  },
}
const PRODUCT_GROUPS: readonly { category: EcosystemCategory; ids: readonly IntegrationPartnerId[] }[] = [
  { category: 'dperps', ids: PERPS_INTEGRATIONS },
  { category: 'dspot', ids: SPOT_INTEGRATIONS },
]
/** A venue's chips read dSPOT and its features first, then dPERPS, in the filters' order. */
const CHIP_ORDER: readonly EcosystemCategory[] = ['dspot', 'dperps']
const PARTNER_CARDS: EcosystemCard[] = [...new Set(PRODUCT_GROUPS.flatMap((group) => group.ids))].map((id) => {
  const categories = CHIP_ORDER.filter((category) =>
    PRODUCT_GROUPS.some((group) => group.category === category && group.ids.includes(id))
  )
  const features = DSPOT_FEATURES.filter((feature) => FEATURE_VENUES[feature].includes(id))
  return {
    id: `partner:${id}`,
    name: INTEGRATION_PARTNERS[id].name,
    ...PARTNER_BRANDING[id],
    categories,
    ...(categories.includes('dspot') && features.length ? { features } : {}),
  }
})

/**
 * Liquidity sources: the solvers quoting for the Swap Aggregator, from the
 * eight approved on 14 October 2026. Odos, Rango and DODO left on 14 December
 * 2026, no longer active; Magpie is now Fly.
 */
const LIQUIDITY_CARDS: EcosystemCard[] = [
  {
    id: 'liquidity:velora',
    name: 'Velora',
    xUrl: 'https://x.com/VeloraDex',
    logo: { src: '/marketing/ecosystem/cards/velora.svg', width: 64, height: 64 },
    categories: ['liquidity'],
  },
  {
    id: 'liquidity:openocean',
    name: 'OpenOcean',
    xUrl: 'https://x.com/de1_ai',
    logo: { src: '/marketing/ecosystem/marks/openocean-mark.svg', width: 31, height: 31 },
    categories: ['liquidity'],
  },
  {
    id: 'liquidity:kyberswap',
    name: 'KyberSwap',
    xUrl: 'https://x.com/KyberNetwork',
    logo: { src: '/marketing/ecosystem/cards/kyberswap.png', width: 256, height: 256 },
    categories: ['liquidity'],
  },
  {
    id: 'liquidity:lumia',
    name: 'Lumia',
    xUrl: 'https://x.com/BuildOnLumia',
    logo: { src: '/marketing/ecosystem/cards/lumia.svg', width: 33, height: 33 },
    categories: ['liquidity'],
  },
  {
    id: 'liquidity:fly',
    name: 'Fly',
    xUrl: 'https://x.com/flytrade_',
    logo: { src: '/marketing/ecosystem/cards/fly.png', width: 256, height: 256 },
    categories: ['liquidity'],
  },
]

/**
 * Tools and integrations. TradingView draws the charts in the dPERPS trading
 * interface, and its licence requires the attribution the card carries (review of
 * 14 December 2026). The card links TradingView's site rather than a social profile.
 */
const TOOL_CARDS: EcosystemCard[] = [
  {
    id: 'tool:tradingview',
    name: 'TradingView',
    xUrl: 'https://www.tradingview.com/',
    logo: { src: '/rebuild/brand-assets/partners/tradingview.svg', width: 48, height: 48 },
    categories: ['tools'],
    noteKey: 'tradingview',
  },
]
/** Each chain's X profile. Robinhood Chain links its official page: no X profile of its own was found (14 December 2026). */
const CHAIN_LINKS: Record<IntegrationChainId, string> = {
  ethereum: 'https://x.com/ethereum',
  bnb: 'https://x.com/BNBChain',
  polygon: 'https://x.com/0xPolygon',
  base: 'https://x.com/base',
  arbitrum: 'https://x.com/arbitrum',
  linea: 'https://x.com/LineaBuild',
  sonic: 'https://x.com/SonicLabs',
  avalanche: 'https://x.com/avax',
  berachain: 'https://x.com/berachain',
  sei: 'https://x.com/SeiNetwork',
  flare: 'https://x.com/FlareNetworks',
  katana: 'https://x.com/katana',
  monad: 'https://x.com/monad',
  robinhood: 'https://robinhood.com/us/en/chain/',
}
/** Original brand colours, as square marks; monochrome marks stay monochrome. */
const CHAIN_LOGOS: Record<IntegrationChainId, EcosystemCard['logo']> = {
  ethereum: { src: '/marketing/ecosystem/cards/ethereum-colour.png', width: 250, height: 250 },
  bnb: { src: '/marketing/ecosystem/cards/bnb-colour.png', width: 256, height: 256 },
  polygon: { src: '/marketing/ecosystem/cards/polygon-colour.png', width: 250, height: 241 },
  base: { src: '/marketing/ecosystem/cards/base-colour.png', width: 200, height: 200 },
  arbitrum: { src: '/marketing/ecosystem/cards/arbitrum-colour.jpg', width: 250, height: 250 },
  linea: { src: '/marketing/ecosystem/cards/linea-colour.png', width: 250, height: 250 },
  avalanche: { src: '/marketing/ecosystem/cards/avalanche-colour.png', width: 250, height: 250 },
  sei: { src: '/marketing/ecosystem/marks/sei-mark.svg', width: 24, height: 24 },
  flare: { src: '/marketing/ecosystem/cards/flare-colour.svg', width: 29, height: 30 },
  katana: { src: '/marketing/ecosystem/chains/katana.svg', width: 27, height: 32 },
  sonic: INTEGRATION_CHAINS.sonic.logo,
  berachain: INTEGRATION_CHAINS.berachain.logo,
  monad: INTEGRATION_CHAINS.monad.logo,
  robinhood: INTEGRATION_CHAINS.robinhood.logo,
}
const CHAIN_CARDS: EcosystemCard[] = (
  Object.entries(INTEGRATION_CHAINS) as [IntegrationChainId, (typeof INTEGRATION_CHAINS)[IntegrationChainId]][]
).map(([id, chain]) => ({
  id: `chain:${id}`,
  ...chain,
  logo: CHAIN_LOGOS[id],
  xUrl: CHAIN_LINKS[id],
  categories: ['chains'],
}))

export const ECOSYSTEM_CARDS: readonly EcosystemCard[] = [
  ...PARTNER_CARDS,
  ...LIQUIDITY_CARDS,
  ...TOOL_CARDS,
  ...CHAIN_CARDS,
]
