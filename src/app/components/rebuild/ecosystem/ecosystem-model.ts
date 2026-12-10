import { ECOSYSTEM_CARDS, type EcosystemCategory, type EcosystemFilter } from '@/content/pages/ecosystem-cards'
import { matchesFilter } from './filter-match'

/**
 * The rebuilt Ecosystem page's fixed data (SPEC RB-15): the filters, the chips
 * and where the page links. Copy is not here; it comes from the rebuild catalog
 * (`rb.ecosystem`). The cards are the published inventory in
 * `ecosystem-cards.ts`, the same 39 the reference shows, in its order.
 */

/** Site pages the page links to, through `localeHref`. */
export const ECOSYSTEM_ROUTES = {
  home: '/',
  contact: '/contact/',
} as const

/**
 * The filter buttons, in the reference's order. `name` is a product name, the
 * same in every language; otherwise the label is catalog copy under
 * `filter.<id>`.
 */
export const FILTERS: readonly { id: EcosystemFilter; name?: string }[] = [
  { id: 'all' },
  { id: 'dperps', name: 'dPERPS' },
  { id: 'dspot', name: 'dSPOT' },
  { id: 'dsltp' },
  { id: 'solvers' },
  { id: 'chains' },
]

/**
 * The chip a card shows for each category. The product chips are names and
 * carry the product's colour class; "Solver" and "Chain" are catalog copy
 * under `card.<key>`.
 */
export const CHIPS: Record<EcosystemCategory, { name: string; className: 'perps' | 'spot' } | { key: string }> = {
  dperps: { name: 'dPERPS', className: 'perps' },
  dspot: { name: 'dSPOT', className: 'spot' },
  dsltp: { name: 'dSLTP', className: 'spot' },
  solvers: { key: 'solver' },
  chains: { key: 'chain' },
}

/** One card as the page draws it. `href` is absent where the card links nowhere. */
export type EcoCard = {
  id: string
  name: string
  href?: string
  logo: string
  categories: readonly EcosystemCategory[]
}

export const CARDS: readonly EcoCard[] = ECOSYSTEM_CARDS.map(({ id, name, xUrl, logo, categories }) => ({
  id,
  name,
  ...(xUrl ? { href: xUrl } : {}),
  logo: logo.src,
  categories,
}))

/** How many cards a filter shows, for the count beside its label. */
export const filterCount = (filter: EcosystemFilter) => CARDS.filter((card) => matchesFilter(card, filter)).length
