import type { Locale } from '@/i18n/locales'

/**
 * The staking figures in the static markup until `/api/network-stats/` answers,
 * and for good if it never does (RB-22). One pair for every page, so a page
 * cannot fall behind the others or skip `formatStake` (#399: home showed
 * `1.1B` to Japanese readers, where the copy writes 11億).
 */
export const STAKE_FALLBACK = 1.1e9
export const GUARDIANS_FALLBACK = '22'

/**
 * The stake figure as the copy writes it (SPEC Appendix B): `1.2B` in
 * English and Korean, `12億` in Japanese, both to a tenth of a billion. Same
 * rule as the reference's `staking-live.js`, so the live value replaces the
 * fallback in the form the copy already uses.
 */
export function formatStake(orbs: number, locale: Locale): string {
  if (locale === 'ja' && orbs >= 1e8) return `${Math.round(orbs / 1e8)}億`
  if (orbs >= 1e9) return `${(orbs / 1e9).toFixed(1).replace(/\.0$/, '')}B`
  if (orbs >= 1e6) return `${Math.round(orbs / 1e6)}M`
  return String(Math.round(orbs))
}
