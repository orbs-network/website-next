import { describe, expect, it } from 'vitest'
import { formatSummary, hostOf, MAX_SUMMARIES_PER_REQUEST, reportFormat, summariseReports } from './csp-report'

const reportUri = {
  'csp-report': {
    'document-uri': 'https://www.orbs.com/dperps/?ref=newsletter&token=secret#top',
    referrer: 'https://news.example/article?id=42',
    'violated-directive': "img-src 'self' data: https://images.ctfassets.net",
    'effective-directive': 'img-src',
    'original-policy': "default-src 'self'",
    disposition: 'report',
    'blocked-uri': 'https://user:pass@tracker.example:8443/pixel.gif?uid=123',
    'status-code': 200,
    'script-sample': 'alert(document.cookie)',
  },
}

const reportingApi = [
  {
    type: 'csp-violation',
    age: 10,
    url: 'https://www.orbs.com/ko/news/page/2/?q=private',
    user_agent: 'Mozilla/5.0 (Macintosh)',
    body: {
      documentURL: 'https://www.orbs.com/ko/news/page/2/?q=private',
      blockedURL: 'https://evil.example/x.js?session=abc',
      effectiveDirective: 'script-src-elem',
      disposition: 'report',
      sample: 'secret',
      sourceFile: 'https://www.orbs.com/_next/static/chunks/a.js',
    },
  },
  { type: 'deprecation', body: { id: 'X' } },
]

describe('reportFormat', () => {
  it('accepts both report content types, ignoring parameters and case', () => {
    expect(reportFormat('application/csp-report')).toBe('report-uri')
    expect(reportFormat('Application/Reports+JSON; charset=utf-8')).toBe('reporting-api')
  })

  it.each([null, '', 'application/json', 'text/plain', 'constructor', '__proto__'])('refuses %s', (type) => {
    expect(reportFormat(type)).toBeNull()
  })
})

describe('hostOf', () => {
  it('keeps the host and port only, never credentials, path, query or fragment', () => {
    expect(hostOf('https://user:pass@tracker.example:8443/pixel.gif?uid=123#f')).toBe('tracker.example:8443')
  })

  it.each([
    'https://203.0.113.42/private',
    'http://192.168.1.10:8080/x',
    'http://2130706433/',
    'https://[2001:db8::1]/x',
  ])('reduces the IP-addressed URL %s to ip', (value) => {
    expect(hostOf(value)).toBe('ip')
  })

  it.each(['inline', 'eval', 'data', 'blob', 'self'])('keeps the CSP keyword %s', (keyword) => {
    expect(hostOf(keyword)).toBe(keyword)
  })

  it('reduces data: and blob: URLs to their scheme', () => {
    expect(hostOf('data:image/png;base64,AAAA')).toBe('data')
    expect(hostOf('blob:https://www.orbs.com/1234')).toBe('blob')
  })

  it.each([
    ['free text with spaces\n[csp-report] forged line', 'other'],
    ['javascript:alert(1)', 'other'],
    ['', 'none'],
    [42, 'none'],
  ])('reduces %j to %s', (value, expected) => {
    expect(hostOf(value)).toBe(expected)
  })
})

describe('summariseReports', () => {
  it('reads a report-uri report', () => {
    expect(summariseReports('report-uri', reportUri)).toEqual([
      { directive: 'img-src', blocked: 'tracker.example:8443', page: 'www.orbs.com', disposition: 'report' },
    ])
  })

  it('falls back to the violated directive, keeping only its name', () => {
    const { 'effective-directive': _, ...rest } = reportUri['csp-report']
    expect(summariseReports('report-uri', { 'csp-report': rest })?.[0]?.directive).toBe('img-src')
  })

  it('reads the CSP reports in a Reporting API batch and skips other report types', () => {
    expect(summariseReports('reporting-api', reportingApi)).toEqual([
      { directive: 'script-src-elem', blocked: 'evil.example', page: 'www.orbs.com', disposition: 'report' },
    ])
  })

  it('returns null for a body that is not a report of the declared format', () => {
    expect(summariseReports('report-uri', reportingApi)).toBeNull()
    expect(summariseReports('reporting-api', reportUri)).toBeNull()
    expect(summariseReports('report-uri', { 'csp-report': 'x' })).toBeNull()
  })

  it('drops duplicates and caps a batch', () => {
    const many = Array.from({ length: 50 }, (_, i) => ({
      type: 'csp-violation',
      body: {
        effectiveDirective: 'img-src',
        blockedURL: `https://host${i % 20}.example/`,
        documentURL: 'https://www.orbs.com/',
      },
    }))
    const summaries = summariseReports('reporting-api', many)
    expect(summaries).toHaveLength(MAX_SUMMARIES_PER_REQUEST)
    expect(new Set(summaries?.map(formatSummary)).size).toBe(MAX_SUMMARIES_PER_REQUEST)
  })

  it('replaces an invalid directive or disposition rather than logging it', () => {
    const forged = { 'csp-report': { 'effective-directive': 'img-src<script>', disposition: 'all good' } }
    expect(summariseReports('report-uri', forged)).toEqual([
      { directive: 'unknown', blocked: 'none', page: 'none', disposition: 'unknown' },
    ])
  })
})

describe('formatSummary', () => {
  it('is one line with no path, query, sample, referrer or user agent', () => {
    const lines = [
      ...(summariseReports('report-uri', reportUri) ?? []),
      ...(summariseReports('reporting-api', reportingApi) ?? []),
    ].map(formatSummary)
    expect(lines).toEqual([
      '[csp-report] report img-src blocked=tracker.example:8443 page=www.orbs.com',
      '[csp-report] report script-src-elem blocked=evil.example page=www.orbs.com',
    ])
    for (const line of lines) {
      expect(line).not.toMatch(/[\n?#/]|secret|token|uid|pass|alert|Mozilla|news\.example/)
    }
  })
})
