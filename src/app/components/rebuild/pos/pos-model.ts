/**
 * The rebuilt Proof of Stake page's fixed data (SPEC RB-12): where its links
 * go and the committee ring's shape. Copy is not here; it comes from the
 * rebuild catalog (`rb.pos`).
 */

/** Site pages the page links to, through `localeHref`. */
export const POS_ROUTES = {
  home: '/',
  overview: '/overview/',
  /** A blog post, "Orbs V3: Multi-chain Staking". */
  polygonStaking: '/PolygonStakingDate/',
  v25: '/white-papers/orbs-pos-v2-the-age-of-guardians/',
} as const

/** The staking app, the Guardian portal and the contracts, outside the site. */
export const STAKING_APP = 'https://staking.orbs.network/'
export const GUARDIAN_PORTAL = 'https://guardians.orbs.network/'
export const POS_CONTRACTS = 'https://github.com/orbs-network/orbs-ethereum-contracts-v2'

/** "Staking docs", through `docsUrl` (never a docs host literal). */
export const POS_DOCS = '/network/staking'

/**
 * The committee ring (reference `pos.html`, `[data-ip-ring]`): one Guardian
 * per elected seat (21; the reference drew 22, the 14 Dec review corrected it)
 * on an orbit of radius 150 around the centre of a 440 square, each with
 * three Delegators fanned out beyond it.
 */
export const RING_GUARDIAN_COUNT = 21
const C = 220
const ORBIT = 150
/** The Delegators' angular spread either side of their Guardian, and their distance out. */
const FAN = 0.085
const FAN_RADIUS = { side: 196, middle: 206 } as const

const at = (radius: number, angle: number) =>
  [(C + radius * Math.cos(angle)).toFixed(1), (C + radius * Math.sin(angle)).toFixed(1)] as const

/** Each Guardian's three Delegators: the dot and the line back to its Guardian, as the reference draws them. */
export const RING_DELEGATORS = Array.from({ length: RING_GUARDIAN_COUNT }, (_, i) => {
  const angle = -Math.PI / 2 + (2 * Math.PI * i) / RING_GUARDIAN_COUNT
  const [gx, gy] = at(ORBIT, angle)
  return [-1, 0, 1].map((k) => {
    const [x, y] = at(k ? FAN_RADIUS.side : FAN_RADIUS.middle, angle + k * FAN)
    return { x1: gx, y1: gy, x2: x, y2: y }
  })
}).flat()

/**
 * The spokes from the core out towards each Guardian, as "x1 y1 x2 y2", and
 * each Guardian's triangle, at the reference's radii: spokes from r 80 to
 * r 139, triangle tips at r 139.5 with the base at r 155.5, 18px wide. Kept as
 * literals so the server markup is stable; the test checks them against the
 * geometry.
 */
export const RING_SPOKES = [
  '220.0 140.0 220.0 81.0',
  '243.6 143.6 261.0 87.2',
  '265.1 153.9 298.3 105.2',
  '282.5 170.1 328.7 133.3',
  '294.5 190.8 349.4 169.2',
  '299.8 214.0 358.6 209.6',
  '298.0 237.8 355.5 250.9',
  '289.3 260.0 340.4 289.5',
  '274.4 278.6 314.5 321.9',
  '254.7 292.1 280.3 345.2',
  '231.9 299.1 240.7 357.4',
  '208.1 299.1 199.3 357.4',
  '185.3 292.1 159.7 345.2',
  '165.6 278.6 125.5 321.9',
  '150.7 260.0 99.6 289.5',
  '142.0 237.8 84.5 250.9',
  '140.2 214.0 81.4 209.6',
  '145.5 190.8 90.6 169.2',
  '157.5 170.1 111.3 133.3',
  '174.9 153.9 141.7 105.2',
  '196.4 143.6 179.0 87.2',
] as const

export const RING_GUARDIANS = [
  '220.0,80.5 210.9,64.8 229.1,64.8',
  '261.1,86.7 257.1,69.0 274.4,74.4',
  '298.6,104.7 299.9,86.6 314.9,96.9',
  '329.1,133.0 335.7,116.1 347.0,130.3',
  '349.9,169.0 361.1,154.8 367.8,171.8',
  '359.1,209.6 374.1,199.3 375.4,217.5',
  '356.0,251.0 373.3,245.7 369.3,263.4',
  '340.8,289.8 359.0,289.7 349.9,305.5',
  '314.9,322.3 332.2,327.6 318.9,340.0',
  '280.5,345.7 295.5,355.9 279.1,363.8',
  '240.8,357.9 252.1,372.1 234.1,374.8',
  '199.2,357.9 205.9,374.8 187.9,372.1',
  '159.5,345.7 160.9,363.8 144.5,355.9',
  '125.1,322.3 121.1,340.0 107.8,327.6',
  '99.2,289.8 90.1,305.5 81.0,289.7',
  '84.0,251.0 70.7,263.4 66.7,245.7',
  '80.9,209.6 64.6,217.5 65.9,199.3',
  '90.1,169.0 72.2,171.8 78.9,154.8',
  '110.9,133.0 93.0,130.3 104.3,116.1',
  '141.4,104.7 125.1,96.9 140.1,86.6',
  '178.9,86.7 165.6,74.4 182.9,69.0',
] as const

/** The two hexagons round the L3 sphere: the outline and the filled core. */
export const RING_HEXO = '220.0,124.0 303.1,172.0 303.1,268.0 220.0,316.0 136.9,268.0 136.9,172.0'
export const RING_CORE = '220.0,140.0 289.3,180.0 289.3,260.0 220.0,300.0 150.7,260.0 150.7,180.0'

/**
 * Which Guardians start lit: every third, as in the reference. Its script then
 * toggles one every `RING_TICK_MS`, stepping `RING_STEP` round the ring.
 */
export const RING_LIT = (i: number) => i % 3 === 0
export const RING_TICK_MS = 260
export const RING_STEP = 5
