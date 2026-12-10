import type { EcosystemCategory, EcosystemFilter } from '@/content/pages/ecosystem-cards'

/**
 * Whether a card shows under a filter, as the reference's `inner.js` decides
 * it. Its own module so the client filter does not import the card inventory.
 */
export const matchesFilter = (card: { categories: readonly EcosystemCategory[] }, filter: EcosystemFilter) =>
  filter === 'all' || card.categories.includes(filter)
