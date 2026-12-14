/**
 * The rebuilt dSPOT page's fixed data (SPEC RB-07): where its links go, the
 * solver logos and the comparison table. Copy is not here; it comes from the
 * rebuild catalog (`rb.dspot`).
 *
 * The solvers are the reference's and only the reference's: the spec forbids
 * adding partner or liquidity names. The comparison names its competitors
 * "Competitor A/B/C" on purpose (SPEC RB-07); never put real names here.
 */

/** Docs paths, through `docsUrl` (never a docs host literal). */
export const DSPOT_DOCS = {
  root: '/',
  quickstart: '/quickstart/limit-order',
  twap: '/dspot/twap',
  limit: '/dspot/limit-orders',
  sltp: '/dspot/stop-loss-take-profit',
  swap: '/dspot/swap-aggregator',
  sltpWallet: '/dspot/guides/sltp-wallet',
  twapRecurring: '/dspot/guides/twap-recurring',
  aiAgent: '/dspot/guides/ai-agent',
} as const

/** Site pages the page links to, through `localeHref`. */
export const DSPOT_ROUTES = {
  home: '/',
  dperps: '/dperps/',
  security: '/security-and-audits/',
  contact: '/contact/',
} as const

/** The live demo the hero points at (the reference's own link). */
export const LIVE_DEMO_URL = 'https://swap.orbs.network/dev?tab=twap'

export interface Solver {
  name: string
  src: string
}

const S = '/rebuild/dspot/solvers'

/** "Solvers competing for Swap Aggregator quotes", in the reference's order. */
export const SOLVERS: readonly Solver[] = [
  { name: 'Velora', src: `${S}/velora.svg` },
  { name: 'OpenOcean', src: `${S}/openocean-dark.svg` },
  { name: 'KyberSwap', src: `${S}/kyberswap.svg` },
  { name: 'Lumia', src: `${S}/lumia.svg` },
  { name: 'Fly', src: `${S}/fly.svg` },
]

/**
 * The marquee's four passes over the solvers, as the reference has them: the
 * first two carry names (Fly's, formerly Magpie, as a word beside an unlabelled mark), the
 * last two are unlabelled copies that keep the loop seamless.
 */
export const MARQUEE: readonly { solver: Solver; labelled: boolean }[] = [0, 1, 2, 3].flatMap((pass) =>
  SOLVERS.map((solver) => ({ solver, labelled: pass < 2 }))
)

/** A table cell's verdict: the reference's `cm-*` modifier. */
export type Mark = 'y' | 'n' | 'na' | 'p' | 'u'

/** Each verdict's glyph and the catalog key of its accessible name. */
export const MARKS: Record<Mark, { glyph: string; label: string }> = {
  y: { glyph: '✓', label: 'compare.mark.supported' },
  n: { glyph: '✕', label: 'compare.mark.notSupported' },
  na: { glyph: '–', label: 'compare.mark.notApplicable' },
  p: { glyph: '◐', label: 'compare.mark.partial' },
  u: { glyph: '?', label: 'compare.mark.unconfirmed' },
}

/** The legend's order, as in the reference (the last has no catalog string of its own). */
export const LEGEND: readonly Mark[] = ['y', 'p', 'n', 'na', 'u']

/** Words in the table: a catalog key, or a product name that is not catalog copy. */
export type Label = { key: string } | { literal: string }

export interface CompareCell {
  mark: Mark
  note?: Label
}

export interface CompareRow {
  id: string
  feature: Label
  /** Orbs dSPOT, then Competitors A, B and C. */
  cells: readonly [CompareCell, CompareCell, CompareCell, CompareCell]
}

const k = (key: string): Label => ({ key })
const y: CompareCell = { mark: 'y' }
const n: CompareCell = { mark: 'n' }

const ROWS = {
  limit: { id: 'limit', feature: k('modules.limit.kicker'), cells: [y, y, y, y] },
  twap: {
    id: 'twap',
    feature: { literal: 'TWAP' },
    cells: [y, y, y, { mark: 'p', note: k('compare.notes.notPackaged') }],
  },
  sltp: {
    id: 'sltp',
    feature: k('modules.sltp.kicker'),
    cells: [
      y,
      y,
      { mark: 'p', note: k('compare.notes.orderFramework') },
      { mark: 'p', note: k('compare.notes.notPackaged') },
    ],
  },
  regularWallet: {
    id: 'regularWallet',
    feature: k('compare.rows.regularWallet'),
    cells: [y, y, { mark: 'n', note: k('compare.notes.needsSafe') }, { mark: 'na' }],
  },
  minimumOutput: { id: 'minimumOutput', feature: k('compare.rows.minimumOutput'), cells: [y, n, y, y] },
  contractChecked: {
    id: 'contractChecked',
    feature: k('compare.rows.contractChecked'),
    cells: [
      // "Signed order" is the signing window's title string.
      { mark: 'y', note: k('sign.window.title') },
      { mark: 'n', note: k('compare.notes.vendorServers') },
      { mark: 'n', note: k('compare.notes.offchainBook') },
      { mark: 'n', note: k('compare.notes.offchainBook') },
    ],
  },
  cancelOnchain: {
    id: 'cancelOnchain',
    feature: k('compare.rows.cancelOnchain'),
    cells: [y, { mark: 'n', note: k('compare.notes.offchainMessage') }, { mark: 'u' }, y],
  },
  robinhood: {
    id: 'robinhood',
    feature: k('compare.rows.robinhood'),
    cells: [
      { mark: 'y', note: k('compare.notes.kodiak') },
      { mark: 'p', note: k('compare.notes.chainListed') },
      n,
      { mark: 'p', note: k('compare.notes.chainListed') },
    ],
  },
  perps: {
    id: 'perps',
    feature: k('compare.rows.perps'),
    cells: [{ mark: 'y', note: { literal: 'dPERPS' } }, n, n, n],
  },
} satisfies Record<string, CompareRow>

/** The table on show: the four rows that tell the products apart. */
export const KEY_ROWS: readonly CompareRow[] = [
  ROWS.regularWallet,
  ROWS.minimumOutput,
  ROWS.contractChecked,
  ROWS.perps,
]

/** "Show the full comparison". */
export const FULL_ROWS: readonly CompareRow[] = [
  ROWS.limit,
  ROWS.twap,
  ROWS.sltp,
  ROWS.regularWallet,
  ROWS.minimumOutput,
  ROWS.contractChecked,
  ROWS.cancelOnchain,
  ROWS.robinhood,
  ROWS.perps,
]

/** The column heads after Orbs dSPOT. */
export const COMPETITORS = ['compare.competitorA', 'compare.competitorB', 'compare.competitorC'] as const
