/**
 * The rebuilt Network overview page's fixed data (SPEC RB-11): where its
 * links go, the chains it names and the drawings' shapes. Copy is not here;
 * it comes from the rebuild catalog (`rb.overview`).
 *
 * The chain names are the reference's and only the reference's: the spec
 * forbids adding chain, partner or exchange names, so the list is the whole set.
 */

/** Site pages the page links to, through `localeHref`. */
export const OVERVIEW_ROUTES = {
  home: '/',
  dperps: '/dperps/',
  dspot: '/dspot/',
  executionServices: '/execution-services/',
  pos: '/pos/',
  security: '/security-and-audits/',
  governance: '/governance/',
  contact: '/contact/',
} as const

/** "Start building": the docs home, through `docsUrl` (never a docs host literal). */
export const OVERVIEW_DOCS_START = '/'

/** "Network status", outside the site. */
export const NETWORK_STATUS = 'https://status.orbs.network/'

const C = '/rebuild/home/chains'

/** The map's bottom tier, "L1 and L2", in the reference's order. Names, not copy. */
export const OVERVIEW_CHAINS: readonly { name: string; src: string }[] = [
  { name: 'Robinhood Chain', src: `${C}/robinhood-chain.png` },
  { name: 'BNB Chain', src: `${C}/bnb.png` },
  { name: 'Arbitrum', src: `${C}/arbitrum.png` },
  { name: 'Polygon', src: `${C}/polygon.png` },
  { name: 'Monad', src: `${C}/monad.png` },
  { name: 'Sonic', src: `${C}/sonic.png` },
  { name: 'Base', src: `${C}/base.png` },
  { name: 'Sei', src: `${C}/sei.png` },
]

/**
 * The Guardians strip's dots, and which start lit: every fourth, as in the
 * reference. Its script then toggles one every `GUARD_TICK_MS`, stepping by
 * `GUARD_STEP` around the strip. One dot per elected Guardian (21; the
 * reference drew 22). The step must share no factor with the count, or the
 * walk only ever visits some of the dots: the reference's 7 would visit 3 of 21.
 */
export const GUARD_DOTS = 21
export const GUARD_LIT = (i: number) => i % 4 === 0
export const GUARD_TICK_MS = 420
export const GUARD_STEP = 5

/** The security drawing's bars, one per elected Guardian (21), each Guardian's stake height in %: illustrative, as the reference labels it. */
export const STAKE_BARS = [63, 66, 60, 61, 79, 45, 77, 37, 77, 41, 81, 56, 62, 62, 69, 69, 50, 81, 45, 67, 85] as const
