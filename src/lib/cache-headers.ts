/**
 * Caching beyond Next's defaults. Files in `public/` get `max-age=0`, a
 * revalidation on every page; the fonts in `public/fonts/` are named by a hash
 * of their bytes (`scripts/subset-pretendard-hangul.mjs`), so a changed font is
 * a new URL and the old one can be kept for good.
 */
export function cacheHeaders() {
  return [
    { source: '/fonts/:file', headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }] },
  ]
}
