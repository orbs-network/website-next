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

/** The fallback staking figures, in the static markup until `/api/network-stats/` answers (RB-22). */
export const STAKE_FALLBACK = 1.1e9
export const GUARDIANS_FALLBACK = '22'

/**
 * The committee ring (reference `pos.html`, `[data-ip-ring]`): 22 Guardians
 * on an orbit of radius 150 around the centre of a 440 square, each with
 * three Delegators fanned out beyond it.
 */
export const RING_GUARDIAN_COUNT = 22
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
 * each Guardian's triangle. Transcribed rather than computed: the reference
 * rounded them from slightly different angles, so a formula misses 16 of the
 * 22 by a tenth of a pixel.
 */
export const RING_SPOKES = [
  '220.0 140.0 220.0 81.0',
  '242.6 143.2 259.2 86.6',
  '263.2 152.7 295.1 103.1',
  '280.5 167.6 325.1 129.0',
  '292.8 186.8 346.4 162.3',
  '299.2 208.6 357.6 200.3',
  '299.2 231.4 357.6 239.7',
  '292.8 253.2 346.4 277.7',
  '280.5 272.4 325.1 311.0',
  '263.2 287.3 295.1 336.9',
  '242.6 296.8 259.2 353.4',
  '220.0 300.0 220.0 359.0',
  '197.4 296.8 180.8 353.4',
  '176.8 287.3 144.9 336.9',
  '159.5 272.4 114.9 311.0',
  '147.2 253.2 93.6 277.7',
  '140.8 231.4 82.4 239.7',
  '140.8 208.6 82.4 200.3',
  '147.2 186.8 93.6 162.3',
  '159.5 167.6 114.9 129.0',
  '176.8 152.7 144.9 103.1',
  '197.4 143.2 180.8 86.6',
] as const

export const RING_GUARDIANS = [
  '220.0,80.5 210.9,64.8 229.1,64.8',
  '259.3,86.2 255.1,68.5 272.5,73.6',
  '295.4,102.6 296.3,84.5 311.6,94.3',
  '325.5,128.7 331.4,111.5 343.3,125.2',
  '346.8,162.1 357.4,147.2 365.0,163.8',
  '358.1,200.2 372.4,189.0 375.0,207.0',
  '358.1,239.8 375.0,233.0 372.4,251.0',
  '346.8,277.9 365.0,276.2 357.4,292.8',
  '325.5,311.3 343.3,314.8 331.4,328.5',
  '295.4,337.4 311.6,345.7 296.3,355.5',
  '259.3,353.8 272.5,366.4 255.1,371.5',
  '220.0,359.5 229.1,375.2 210.9,375.2',
  '180.7,353.8 184.9,371.5 167.5,366.4',
  '144.6,337.4 143.7,355.5 128.4,345.7',
  '114.5,311.3 108.6,328.5 96.7,314.8',
  '93.2,277.9 82.6,292.8 75.0,276.2',
  '81.9,239.8 67.6,251.0 65.0,233.0',
  '81.9,200.2 65.0,207.0 67.6,189.0',
  '93.2,162.1 75.0,163.8 82.6,147.2',
  '114.5,128.7 96.7,125.2 108.6,111.5',
  '144.6,102.6 128.4,94.3 143.7,84.5',
  '180.7,86.2 167.5,73.6 184.9,68.5',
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
