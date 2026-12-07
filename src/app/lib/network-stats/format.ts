import type { Locale } from '@/i18n/locales'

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
