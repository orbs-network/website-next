import { buildCustomRoute } from 'next/dist/lib/build-custom-route'
import { describe, expect, it } from 'vitest'
import { HANGUL_SITE_FONT } from '@/app/(ko)/fonts/pretendard/hangul-site-font'
import { cacheHeaders } from './cache-headers'

/** The Cache-Control the rules give a path, as Next compiles their sources. */
function cacheControlFor(path: string): string | undefined {
  const rule = cacheHeaders().find((r) => new RegExp(buildCustomRoute('header', r).regex, 'i').test(path))
  return rule?.headers.find((h) => h.key === 'Cache-Control')?.value
}

describe('cache headers', () => {
  it('keep the content-hashed Korean font for a year', () => {
    expect(cacheControlFor(HANGUL_SITE_FONT)).toBe('public, max-age=31536000, immutable')
  })

  it.each(['/', '/ko/', '/ko/faq/', '/fonts', '/fontsx/a.woff2', '/marketing/brand-assets/orbs-logo.svg'])(
    'leave %s to the defaults',
    (path) => {
      expect(cacheControlFor(path)).toBeUndefined()
    }
  )
})
