import { preload } from 'react-dom'
import { ROOT_METADATA, RootShell } from '@/app/components/layout/root-shell'
import { HANGUL_SITE_FONT } from './fonts/pretendard/hangul-site-font'
import './fonts/pretendard/pretendard.css'
// After the slices: the face declared last wins where ranges overlap (see `scripts/subset-pretendard-hangul.mjs`).
import './fonts/pretendard/hangul-site.css'

/**
 * Pretendard, sliced by Unicode range (`fonts/pretendard/pretendard.css`), after
 * Montserrat in the stack: Montserrat sets the Latin, Pretendard the Hangul.
 *
 * Not through next/font, which preloaded the whole 2 MB file on every route,
 * English and Japanese included, as the build lists every root layout's fonts
 * on all of them (Lighthouse mobile LCP 13.5s on the English home page, SPEC
 * RB-27). Nothing is preloaded now: a slice downloads when a page shows one of
 * its characters, with the metric-matched fallback until then. The Hangul the
 * site's copy uses comes from one smaller file, `hangul-site.css`, instead of
 * the Hangul slices, and that file is the one preload: every Korean page needs
 * it, and found only through the stylesheet it arrived late enough to hold up
 * first paint. Called here, the preload reaches Korean routes alone.
 */
const PRETENDARD = "'Pretendard Variable', 'Pretendard Hangul Fallback', 'Pretendard Fallback', system-ui, sans-serif"

export const metadata = ROOT_METADATA

/** Root layout for Korean, served under the legacy `/ko/` prefix. */
export default function KoreanRootLayout({ children }: { children: React.ReactNode }) {
  preload(HANGUL_SITE_FONT, { as: 'font', type: 'font/woff2', crossOrigin: 'anonymous' })
  return (
    <RootShell locale="ko" fallbackFontFamily={PRETENDARD}>
      {children}
    </RootShell>
  )
}
