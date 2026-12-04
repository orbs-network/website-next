import { DM_Mono } from 'next/font/google'

/**
 * DM Mono, for the brand assets page's specimen and swatch labels (SPEC RB-02).
 *
 * Not in the root shell on purpose: next/font preloads a font on every route
 * whose layout imports it, and one page uses this. The page that does applies
 * `dmMono.variable` to its root and uses `font-rb-dm-mono`.
 *
 * next/font downloads the files at build time and serves them from this site,
 * so no reader's browser requests Google Fonts.
 */
export const dmMono = DM_Mono({
  subsets: ['latin'],
  weight: ['300', '400', '500'],
  variable: '--rb-font-dm-mono',
  display: 'swap',
})
