import type { Locale } from '@/i18n/locales'

/**
 * Structural data for the Overview page — destinations and ordering. Copy lives
 * under `pages.overview` in the message catalogs.
 *
 * Each product card links to its product page. The legacy cards did not, which
 * left a page describing four protocols with no way to reach any of them. Their
 * lockups and colours live with the page (see `PRODUCT_PRESENTATION`), because
 * Tailwind only scans `src/app` and `src/components`.
 */
export const OVERVIEW_PRODUCTS = [
  { id: 'dtwap', href: '/dtwap' },
  { id: 'dlimit', href: '/dlimit' },
  { id: 'liquidityHub', href: '/liquidity-hub' },
  { id: 'perpetualHub', href: '/dperps' },
] as const

export const OVERVIEW_REFRESH_PRODUCTS = [
  { id: 'dspot', href: '/dspot' },
  { id: 'dperps', href: '/dperps' },
  { id: 'executionServices', href: '/execution-services' },
] as const

export function overviewProductsForLocale(locale: Locale) {
  return locale !== 'ja' ? OVERVIEW_REFRESH_PRODUCTS : OVERVIEW_PRODUCTS
}

export type OverviewProductId =
  (typeof OVERVIEW_PRODUCTS)[number]['id'] | (typeof OVERVIEW_REFRESH_PRODUCTS)[number]['id']

/**
 * The three reader benefits, in legacy order. Text only: the legacy icons were
 * generic line art, and the master's points carry none.
 */
export const OVERVIEW_BENEFITS = ['access', 'pricing', 'decentralization'] as const

export const OVERVIEW_LINKS = {
  /** Legacy locale heroes scroll to the protocol cards on this page. */
  protocols: '#protocols',
  /** The rebuilt home's product sections open at "Why Orbs" (dPERPS), then dSPOT. */
  products: '/#why',
  staking: '/pos',
  contact: '/contact',
} as const

/**
 * The closing block's scrolling phrases: the three things "What is Orbs?" says
 * the network provides, so the marquee repeats the page rather than new copy.
 */
export const OVERVIEW_MARQUEE = ['liquidity', 'orders', 'derivatives'] as const

/** Project and mainnet launch dates are distinct facts. */
export const OVERVIEW_HISTORY = ['project', 'mainnet', 'staked'] as const
