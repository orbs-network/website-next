import {
  ECOSYSTEM_CARDS,
  type DspotFeature,
  type EcosystemCategory,
  type EcosystemFilter,
} from '@/content/pages/ecosystem-cards'
import { matchesFilter } from './filter-match'

/**
 * The rebuilt Ecosystem page's fixed data (SPEC RB-15): the filters, the chips
 * and where the page links. Copy is not here; it comes from the rebuild catalog
 * (`rb.ecosystem`). The cards are the published inventory in
 * `ecosystem-cards.ts`, in the reference's order, updated to the 14 December
 * 2026 partner list.
 */

/** Site pages the page links to, through `localeHref`. */
export const ECOSYSTEM_ROUTES = {
  home: '/',
  contact: '/contact/',
} as const

/** The filter buttons, in the order of the 14 December 2026 review. Labels are catalog copy under `filter.<id>`. */
export const FILTERS: readonly { id: EcosystemFilter }[] = [
  { id: 'all' },
  { id: 'dspot' },
  { id: 'dperps' },
  { id: 'liquidity' },
  { id: 'tools' },
  { id: 'chains' },
]

export type ChipSpec = { name: string; className: 'perps' | 'spot' } | { key: string }

/**
 * The chip a card shows for each category. The product chips are names and
 * carry the product's colour class; "Liquidity source", "Tool" and "Chain" are
 * catalog copy under `card.<key>`.
 */
export const CHIPS: Record<EcosystemCategory, ChipSpec> = {
  dspot: { name: 'dSPOT', className: 'spot' },
  dperps: { name: 'dPERPS', className: 'perps' },
  liquidity: { key: 'liquidity' },
  tools: { key: 'tool' },
  chains: { key: 'chain' },
}

/** The dSPOT feature chips, names in every language, in dSPOT's colour. */
export const FEATURE_CHIPS: Record<DspotFeature, ChipSpec> = {
  swapAggregator: { name: 'Swap Aggregator', className: 'spot' },
  dlimit: { name: 'dLIMIT', className: 'spot' },
  dtwap: { name: 'dTWAP', className: 'spot' },
  dsltp: { name: 'dSLTP', className: 'spot' },
}

/** One card as the page draws it. `href` is absent where the card links nowhere. */
export type EcoCard = {
  id: string
  name: string
  href?: string
  logo: string
  categories: readonly EcosystemCategory[]
  /** Its chips in order: each category, with the dSPOT features straight after dSPOT. */
  chips: readonly ChipSpec[]
  /** Catalog key under `card.` for a line under the name. */
  noteKey?: string
}

export const CARDS: readonly EcoCard[] = ECOSYSTEM_CARDS.map(
  ({ id, name, xUrl, logo, categories, features = [], noteKey }) => ({
    id,
    name,
    ...(xUrl ? { href: xUrl } : {}),
    logo: logo.src,
    categories,
    chips: categories.flatMap((category) =>
      category === 'dspot' ? [CHIPS.dspot, ...features.map((f) => FEATURE_CHIPS[f])] : [CHIPS[category]]
    ),
    ...(noteKey ? { noteKey } : {}),
  })
)

/** How many cards a filter shows, for the count beside its label. */
export const filterCount = (filter: EcosystemFilter) => CARDS.filter((card) => matchesFilter(card, filter)).length
