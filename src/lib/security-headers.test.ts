import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { buildCustomRoute } from 'next/dist/lib/build-custom-route'
import { describe, expect, it } from 'vitest'
import nextConfig from '../../next.config'
import { cacheHeaders } from './cache-headers'
import { WHITE_PAPERS } from '../content/pages/white-papers'
import {
  CSP_REPORT_PATH,
  EMBEDDED_PDFS,
  ENFORCED_POLICY,
  PERMISSIONS_POLICY,
  REPORT_ONLY_POLICY,
  securityHeaders,
} from './security-headers'

/**
 * The headers Next would send for a path: every rule whose source matches (as
 * Next compiles it into the routes manifest), in order, a later value replacing an earlier one for the same key (the
 * documented "Header Overriding Behavior"). Keys compared case-insensitively,
 * as HTTP does.
 */
function headersFor(path: string): Record<string, string> {
  const merged: Record<string, string> = {}
  for (const rule of securityHeaders()) {
    if (!new RegExp(buildCustomRoute('header', rule).regex, 'i').test(path)) continue
    for (const { key, value } of rule.headers) merged[key.toLowerCase()] = value
  }
  return merged
}

const SITE = {
  'x-content-type-options': 'nosniff',
  'x-frame-options': 'DENY',
  'content-security-policy': "frame-ancestors 'none'",
  'content-security-policy-report-only': REPORT_ONLY_POLICY,
  'reporting-endpoints': `csp-endpoint="${CSP_REPORT_PATH}"`,
  'referrer-policy': 'strict-origin-when-cross-origin',
  'permissions-policy': PERMISSIONS_POLICY,
}

function directives(policy: string): Map<string, string[]> {
  return new Map(
    policy.split(';').map((part) => {
      const [name = '', ...values] = part.trim().split(/\s+/)
      return [name, values]
    })
  )
}

describe('security headers', () => {
  it('are what next.config.ts sends', async () => {
    expect(await nextConfig.headers?.()).toEqual([...securityHeaders(), ...cacheHeaders()])
    expect(nextConfig.poweredByHeader).toBe(false)
  })

  it.each(['/', '/dperps/', '/ko/faq/', '/jp/news/page/2/', '/Some-Post/', '/llms.txt', '/social/en/home.png'])(
    'the site set covers the page or file %s',
    (path) => {
      expect(headersFor(path)).toEqual(SITE)
    }
  )

  it.each(['/_next/static/chunks/app.js', '/api/network-stats/', '/api/csp-report/'])(
    'the site set covers the asset or route handler %s',
    (path) => {
      expect(headersFor(path)).toEqual(SITE)
    }
  )

  it.each(['/oip10-burn/', '/oip10-burn', '/ko/oip10-burn/', '/jp/oip10-burn/'])(
    'the burn tracker page %s keeps no-referrer and cross-origin isolation on top of the site set',
    (path) => {
      expect(headersFor(path)).toEqual({
        ...SITE,
        'referrer-policy': 'no-referrer',
        'cross-origin-opener-policy': 'same-origin',
        'cross-origin-resource-policy': 'same-origin',
      })
    }
  )

  it('the burn tracker API keeps same-origin resources on top of the site set', () => {
    expect(headersFor('/api/oip10-burn/rpc/')).toEqual({ ...SITE, 'cross-origin-resource-policy': 'same-origin' })
  })

  it('frames every embedded white-paper PDF same-origin, and each one is a real file', () => {
    // Every page that renders a paper, including the unlisted ones, embeds its `pdf`.
    expect([...EMBEDDED_PDFS].sort()).toEqual([...new Set(WHITE_PAPERS.map((paper) => paper.pdf))].sort())
    for (const pdf of EMBEDDED_PDFS) {
      expect(existsSync(join('public', pdf)), pdf).toBe(true)
      expect(headersFor(pdf)).toEqual({
        ...SITE,
        'x-frame-options': 'SAMEORIGIN',
        'content-security-policy': "frame-ancestors 'self'",
      })
    }
  })

  it.each([
    '/white-papers/docs/missing.pdf',
    '/white-papers/docs/missing/',
    '/white-papers/docs/',
    `${EMBEDDED_PDFS[0]}x`,
    '/white-papers/docs/ORBS_position_paper_1_7_0_KR_001.pdf',
  ])('any other path under the PDF directory, here %s, refuses all framing', (path) => {
    expect(headersFor(path)).toEqual(SITE)
  })

  it.each(['/white-papers/', '/white-papers/orbs-pos-v2-the-age-of-guardians/', '/ko/white-papers/docs/'])(
    'the page %s still refuses all framing',
    (path) => {
      expect(headersFor(path)).toEqual(SITE)
    }
  )

  it('no rule sets a header twice, so a merged value is never a comma-joined pair', () => {
    for (const rule of securityHeaders()) {
      const keys = rule.headers.map(({ key }) => key.toLowerCase())
      expect(new Set(keys).size).toBe(keys.length)
    }
  })
})

describe('the policies', () => {
  it('enforces frame-ancestors only', () => {
    expect(ENFORCED_POLICY).toBe("frame-ancestors 'none'")
  })

  it('reports against the spec baseline', () => {
    const policy = directives(REPORT_ONLY_POLICY)
    expect(policy.get('default-src')).toEqual(["'self'"])
    expect(policy.get('script-src')).toEqual(["'self'", "'unsafe-inline'", 'https://*.googletagmanager.com'])
    expect(policy.get('style-src')).toEqual(["'self'", "'unsafe-inline'"])
    expect(policy.get('font-src')).toEqual(["'self'"])
    // 'self', not the spec's 'none': the white-paper pages embed our own PDFs.
    expect(policy.get('object-src')).toEqual(["'self'"])
    expect(policy.get('base-uri')).toEqual(["'none'"])
    expect(policy.get('form-action')).toEqual(["'self'"])
    expect(policy.get('img-src')).toEqual(expect.arrayContaining(["'self'", 'data:', 'https://images.ctfassets.net']))
    expect(policy.get('report-uri')).toEqual([CSP_REPORT_PATH])
    expect(policy.get('report-to')).toEqual(['csp-endpoint'])
  })

  it('admits no Google Fonts, public RPC, wildcard or temporary host', () => {
    expect(REPORT_ONLY_POLICY).not.toMatch(/fonts\.(googleapis|gstatic)|publicnode|drpc|netlify\.app|vercel\.app/)
    for (const [, values] of directives(REPORT_ONLY_POLICY)) {
      expect(values).not.toContain('*')
      expect(values).not.toContain('https:')
      expect(values).not.toContain("'unsafe-eval'")
    }
  })

  it('leaves frame-ancestors out of the report-only policy, where browsers ignore it', () => {
    expect(directives(REPORT_ONLY_POLICY).has('frame-ancestors')).toBe(false)
  })
})
