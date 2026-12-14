import type { Locale } from '@/i18n/locales'

/**
 * The rebuilt dPERPS page's fixed data (SPEC RB-06): the live venues, and where
 * its links go. Copy is not here; it comes from the rebuild catalog
 * (`rb.dperps`).
 *
 * The venues are the reference's and only the reference's: the spec forbids
 * adding exchange or partner names, and a card shows a logo and a name, never
 * chain or volume figures.
 */

export interface PerpsVenue {
  name: string
  /** The reference's `r11-*` modifier, which sizes some marks. */
  id: string
  src: string
}

const V = '/rebuild/dperps/venues'

/** "Live venues", in the reference's order. */
export const PERPS_VENUES: readonly PerpsVenue[] = [
  { name: 'QuickSwap', id: 'quickswap', src: `${V}/quickswap.svg` },
  { name: 'THENA', id: 'thena', src: `${V}/thena.svg` },
  { name: 'SpookySwap', id: 'spookyswap', src: `${V}/spookyswap.svg` },
  { name: 'TrebleSwap', id: 'trebleswap', src: `${V}/trebleswap.svg` },
  { name: 'Gryps', id: 'gryps', src: `${V}/gryps.svg` },
  { name: 'Atlantis', id: 'atlantis', src: `${V}/atlantis.svg` },
  { name: 'Carbon', id: 'carbon', src: `${V}/carbon.svg` },
]

/** The live venue the hero points at (the reference's own link, not a partner addition). */
export const LIVE_VENUE_URL = 'https://qperps.exchange'

/** Docs paths, through `docsUrl` (never a docs host literal). */
export const DPERPS_DOCS = { perpsApi: '/dperps/api' } as const

/** Site pages the page links to, through `localeHref`. */
export const DPERPS_ROUTES = {
  home: '/',
  security: '/security-and-audits/',
  contact: '/contact/',
} as const

/**
 * Japanese only: the reference writes two headings differently from the shared
 * catalog string they otherwise use. The "Positions" feature heading is
 * "position management", where the screen's tab is just "positions"; and the
 * DEX card is singular. Both come from the reference's Japanese page, not the
 * catalog, so they live here.
 */
export const JA_OVERRIDES = {
  positionsFeature: 'ポジション管理',
  dexs: 'DEX',
} as const

/** The "DEXs" card heading: a proper noun, not catalog copy, so English except in Japanese. */
export function dexsHeading(locale: Locale): string {
  return locale === 'ja' ? JA_OVERRIDES.dexs : 'DEXs'
}

/**
 * The code sample in the Perps API section, exactly as the reference shows it.
 * Labelled "Example request" on the page; the endpoints are illustrative.
 * Each line is a list of `[class, text]` runs; the class is the token colour.
 */
export type CodeRun = [cls: '' | 'tk-c' | 'tk-s' | 'tk-n', text: string]

export const CODE_SAMPLES: Record<'rest' | 'ws', readonly CodeRun[][]> = {
  rest: [
    [['tk-c', '# Illustrative example']],
    [['', 'GET  /markets']],
    [['', 'POST /orders   {']],
    [
      ['', '  '],
      ['tk-s', '"market"'],
      ['', ': '],
      ['tk-s', '"BTC-PERP"'],
      ['', ','],
    ],
    [
      ['', '  '],
      ['tk-s', '"side"'],
      ['', ': '],
      ['tk-s', '"long"'],
      ['', ','],
    ],
    [
      ['', '  '],
      ['tk-s', '"size"'],
      ['', ': '],
      ['tk-s', '"2000"'],
      ['', ','],
    ],
    [
      ['', '  '],
      ['tk-s', '"leverage"'],
      ['', ': '],
      ['tk-n', '10'],
    ],
    [['', '}']],
    [['', 'GET  /positions']],
  ],
  ws: [
    [['tk-c', '# Illustrative example']],
    [['', 'subscribe  positions']],
    [['', 'subscribe  fills']],
    [['', 'subscribe  funding']],
  ],
}

/** A sample's plain text: what the copy button puts on the clipboard. */
export function sampleText(lines: readonly CodeRun[][]): string {
  return lines.map((runs) => runs.map(([, text]) => text).join('')).join('\n')
}
