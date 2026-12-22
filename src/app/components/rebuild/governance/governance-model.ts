/**
 * The rebuilt Governance page's fixed data (SPEC RB-13): where its links go,
 * the proposal reel's order and timing, and the ledger's rows. Copy is not
 * here; it comes from the rebuild catalog (`rb.governance`).
 */

/** Site pages the page links to, through `localeHref`. */
export const GOVERNANCE_ROUTES = {
  home: '/',
  overview: '/overview/',
  pos: '/pos/',
} as const

/** The Orbs DAO's Snapshot space and the proposals repository, outside the site. */
export const SNAPSHOT_SPACE = 'https://snapshot.org/#/orbs-network.eth'
export const OIPS_REPO = 'https://github.com/orbs-network/OIPs'

/**
 * How long the reel shows each proposal before moving on (reference
 * `rv-c.js`, `DUR`). The progress bar's fill animation in governance.css runs
 * for the same time, and its end is what advances the reel.
 */
export const OIP_DWELL_MS = 6500

export type OipStatus = 'accepted' | 'rejected'

/** One proposal in the hero's reel: its number, outcome and month (a `date.*` key). */
export interface ReelItem {
  n: number
  status: OipStatus
  date: string
}

/** OIP-1 to OIP-11, oldest first, as the reference reel shows them. */
export const REEL: readonly ReelItem[] = [
  { n: 1, status: 'accepted', date: 'aug2022' },
  { n: 2, status: 'accepted', date: 'sep2022' },
  { n: 3, status: 'accepted', date: 'oct2022' },
  { n: 4, status: 'rejected', date: 'dec2022' },
  { n: 5, status: 'accepted', date: 'may2023' },
  { n: 6, status: 'accepted', date: 'sep2023' },
  { n: 7, status: 'accepted', date: 'nov2023' },
  { n: 8, status: 'accepted', date: 'nov2023' },
  { n: 9, status: 'accepted', date: 'aug2026' },
  { n: 10, status: 'accepted', date: 'nov2026' },
  { n: 11, status: 'accepted', date: 'dec2026' },
]

/**
 * One ledger row. `post` is a blog post slug (posts live at the site root,
 * `/<slug>/`); `href` is a link off the site. `id` is the OIP number, or
 * absent for a post that is not a proposal. `key` names its `ledger.*` copy.
 */
export type LedgerRow = {
  key: string
  id?: number
  status: OipStatus | 'post'
  date: string
} & ({ post: string; href?: never } | { href: string; post?: never })

const issue = (n: number) => `${OIPS_REPO}/issues/${n}`

/** The governance history, newest year first, rows in the reference's order. */
export const LEDGER: readonly { year: number; rows: readonly LedgerRow[] }[] = [
  {
    year: 2026,
    rows: [
      {
        key: 'oip11',
        id: 11,
        status: 'accepted',
        date: 'dec2026',
        post: 'oip-11-approval-of-lfg-orbs-as-a-certified-guardian',
      },
      { key: 'oip10', id: 10, status: 'accepted', date: 'nov2026', post: 'oip-10-season-1-tokenomics-token-burn' },
      {
        key: 'oip9',
        id: 9,
        status: 'accepted',
        date: 'aug2026',
        post: 'OIP-9-Passes-Over-350M-ORBS-Vote-to-Establish-the-Orbs-DAO',
      },
    ],
  },
  {
    year: 2023,
    rows: [
      { key: 'oip8', id: 8, status: 'accepted', date: 'nov2023', href: issue(9) },
      { key: 'oip7', id: 7, status: 'accepted', date: 'nov2023', href: issue(8) },
      {
        key: 'oip6',
        id: 6,
        status: 'accepted',
        date: 'sep2023',
        post: 'OIP-6-Relief-for-Multichain-bridged-ORBS-Token-Holders',
      },
      { key: 'oip5', id: 5, status: 'accepted', date: 'may2023', post: 'OIP-5-Recover-Compromised-Funds' },
    ],
  },
  {
    year: 2022,
    rows: [
      { key: 'oip4', id: 4, status: 'rejected', date: 'dec2022', post: 'OIP-4-Allocate-ORBS-to-Compensate-FTX-Users' },
      { key: 'oip3', id: 3, status: 'accepted', date: 'oct2022', post: 'Introducing-Orbs-Improvement-Proposals' },
      { key: 'oip0', id: 0, status: 'accepted', date: 'oct2022', href: issue(1) },
      { key: 'oip2', id: 2, status: 'accepted', date: 'sep2022', post: 'Proposal-to-Set-Minimum-Self-Delegation' },
      { key: 'oip1', id: 1, status: 'accepted', date: 'aug2022', post: 'proposal-1-reinstate-minimum-self-delegation' },
      { key: 'proposalPost', status: 'post', date: 'aug2022', post: 'Proposal-to-Reinstate-Minimum-Self-Delegation' },
      { key: 'introPost', status: 'post', date: 'aug2022', post: 'introducing-orbs-governance' },
    ],
  },
]

/** A ledger row's status chip class, as the reference names them. */
export const STATUS_CLASS: Record<LedgerRow['status'], string> = { accepted: 'ok', rejected: 'no', post: 'post' }
