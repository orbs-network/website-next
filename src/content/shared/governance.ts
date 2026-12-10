/**
 * The posts the retired `/governance-blog` index listed.
 *
 * A curated list because Contentful has no category field: the legacy page was
 * a hand-kept list too, and these eight are exactly what it showed on
 * 2026-09-30 — the governance launch, the first Snapshot votes and OIP-4 to
 * OIP-6. Every one is live on this site at its root URL.
 *
 * The Governance page (RB-13) replaced the index and redirects it, on the
 * condition that it links all eight (SPEC RB-13). Its model test holds it to
 * that, so a row cannot be dropped from the page without failing CI.
 */
export const GOVERNANCE_POST_SLUGS: readonly string[] = [
  'OIP-6-Relief-for-Multichain-bridged-ORBS-Token-Holders',
  'OIP-5-Recover-Compromised-Funds',
  'OIP-4-Allocate-ORBS-to-Compensate-FTX-Users',
  'Introducing-Orbs-Improvement-Proposals',
  'Proposal-to-Set-Minimum-Self-Delegation',
  'proposal-1-reinstate-minimum-self-delegation',
  'Proposal-to-Reinstate-Minimum-Self-Delegation',
  'introducing-orbs-governance',
]
