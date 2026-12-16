/**
 * Structural data for the Venues page (#157). Copy lives under `pages.venues`.
 *
 * Rebuilt on the Institutional page's design system (design QA, 16 Dec 2026):
 * the page itself is `src/app/components/rebuild/venues/`.
 *
 * The new content handoff supplies Contact and trading-documentation CTAs.
 * The earlier UI-kit pitch and frontend diagram have been replaced by the
 * SushiSwap case study.
 */

import { FEATURED_INTEGRATIONS, integrationPartner } from '@/content/shared/integrations'
import type { LogoRowItem } from '@/components/marketing/logo-row'

export const VENUES_PARTNERS: readonly LogoRowItem[] = FEATURED_INTEGRATIONS.map((id) => {
  const partner = integrationPartner(id)
  return {
    name: partner.name,
    logo: partner.logo && {
      ...partner.logo,
      src: partner.logo.src.replace('-on-light.', '.'),
      onLight: partner.logo.src,
    },
    wordmark: true,
  }
})

/**
 * The rendered height of each partner wordmark, in px, so the row reads as one
 * size: the files' own heights differ with their padding and icon, and set to
 * one height the bold, iconless marks (Sushi, SwapX) shout over the rest. Set by eye
 * against the Institutional page's row (`INSTITUTIONAL_VENUES`), which shares four of them.
 */
const LOGO_HEIGHT: Record<(typeof FEATURED_INTEGRATIONS)[number], number> = {
  pancakeswap: 21,
  sushiswap: 20,
  thena: 23,
  quickswap: 30,
  spookyswap: 28,
  swapx: 20,
}

export type VenueLogo = { name: string; light: string; dark: string; width: number; height: number }

/** The partner wordmarks, a file per theme, at their rendered size (`width` follows the file's ratio). */
export const VENUES_LOGOS: readonly VenueLogo[] = FEATURED_INTEGRATIONS.flatMap((id) => {
  const { name, logo } = integrationPartner(id)
  if (!logo) return []
  const height = LOGO_HEIGHT[id]
  return [
    {
      name,
      light: logo.src,
      dark: logo.src.replace('-on-light.', '.'),
      width: Math.round((logo.width / logo.height) * height),
      height,
    },
  ]
})

export const VENUES_LINKS = {
  home: '/',
  contact: '/contact',
} as const

/**
 * The three closing statements, in design order. They were a scrolling
 * marquee; they are now the closing band's headline, read as one line
 * ("Advanced orders. More liquidity routes. Your brand."). Catalog keys keep
 * the `marquee` name so the translations did not move.
 */
export const VENUES_CLOSING = ['advancedOrders', 'liquidityRoutes', 'yourBrand'] as const

/** The case study's three highlights, in design order. */
export const VENUES_CALLOUTS = ['execution', 'orders', 'chains'] as const
