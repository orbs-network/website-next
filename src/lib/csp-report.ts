/**
 * CSP violation reports, reduced to what is worth a log line (SPEC RB-25).
 *
 * Browsers send two formats:
 *  - `application/csp-report`, from `report-uri`: one object under
 *    `csp-report`, with hyphenated keys (Firefox, Safari, older Chrome);
 *  - `application/reports+json`, from `report-to` and `Reporting-Endpoints`: an
 *    array of reports, CSP ones typed `csp-violation`, camelCase keys under
 *    `body` (current Chrome and Edge, which then ignore `report-uri`).
 *
 * The summary keeps the directive and HOSTS only. A report carries the full
 * document URL and blocked URL (paths, query strings, sometimes tokens), the
 * referrer, a script sample and the user agent, and the route around this
 * knows the client address. None of that is needed to fix a policy, and all
 * of it is personal data or close to it, so none of it reaches a log.
 */

/** The content types the endpoint accepts, mapped to the format they carry. */
export const REPORT_CONTENT_TYPES = {
  'application/csp-report': 'report-uri',
  'application/reports+json': 'reporting-api',
} as const

export type ReportFormat = (typeof REPORT_CONTENT_TYPES)[keyof typeof REPORT_CONTENT_TYPES]

/** The most reports one request may log; the rest are dropped. A batch past this is noise or abuse. */
export const MAX_SUMMARIES_PER_REQUEST = 5

export type ViolationSummary = {
  directive: string
  blocked: string
  page: string
  disposition: 'enforce' | 'report' | 'unknown'
}

/** The format for a request's `Content-Type`, ignoring parameters such as `charset`; null when not accepted. */
export function reportFormat(contentType: string | null): ReportFormat | null {
  const type = contentType?.split(';')[0]?.trim().toLowerCase() ?? ''
  return Object.hasOwn(REPORT_CONTENT_TYPES, type)
    ? REPORT_CONTENT_TYPES[type as keyof typeof REPORT_CONTENT_TYPES]
    : null
}

/**
 * The CSP keywords a blocked "URL" can be instead of a URL. Anything else that
 * does not parse as a URL is reported as `other`, so a crafted value cannot
 * write arbitrary text into the log.
 */
const BLOCKED_KEYWORDS = new Set([
  'inline',
  'eval',
  'wasm-eval',
  'data',
  'blob',
  'self',
  'trusted-types-policy',
  'trusted-types-sink',
])

const HOST = /^[a-z0-9.-]{1,253}(:\d{1,5})?$/
/** An IPv4 literal, as `URL` normalises one (IPv6 literals keep their brackets, which `HOST` already refuses). */
const IPV4 = /^\d{1,3}(\.\d{1,3}){3}(:\d{1,5})?$/

/**
 * A URL's host (with any port), or a CSP keyword; never a path, query,
 * fragment or credentials. An IP address is `ip`: a resource served from a
 * bare address can be somebody's own machine, and the address is personal
 * data the log has no use for.
 */
export function hostOf(value: unknown): string {
  if (typeof value !== 'string' || value === '') return 'none'
  const keyword = value.toLowerCase()
  if (BLOCKED_KEYWORDS.has(keyword)) return keyword
  try {
    const url = new URL(value)
    if (url.protocol === 'data:' || url.protocol === 'blob:') return url.protocol.slice(0, -1)
    if (IPV4.test(url.host) || url.host.startsWith('[')) return 'ip'
    return HOST.test(url.host) ? url.host : 'other'
  } catch {
    return 'other'
  }
}

const DIRECTIVE = /^[a-z-]{1,40}$/

/** The directive's name alone: `violated-directive` can carry its whole value ("img-src 'self' ..."). */
function directiveOf(value: unknown): string {
  if (typeof value !== 'string') return 'unknown'
  const name = value.trim().split(/\s+/)[0]?.toLowerCase() ?? ''
  return DIRECTIVE.test(name) ? name : 'unknown'
}

function dispositionOf(value: unknown): ViolationSummary['disposition'] {
  return value === 'enforce' || value === 'report' ? value : 'unknown'
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/** One `csp-report` object (report-uri format). */
function fromReportUri(report: Record<string, unknown>): ViolationSummary {
  return {
    directive: directiveOf(report['effective-directive'] ?? report['violated-directive']),
    blocked: hostOf(report['blocked-uri']),
    page: hostOf(report['document-uri']),
    disposition: dispositionOf(report.disposition),
  }
}

/** One Reporting API `csp-violation` body. */
function fromReportingApi(body: Record<string, unknown>): ViolationSummary {
  return {
    directive: directiveOf(body.effectiveDirective),
    blocked: hostOf(body.blockedURL),
    page: hostOf(body.documentURL),
    disposition: dispositionOf(body.disposition),
  }
}

/**
 * The violations in a parsed request body, at most `MAX_SUMMARIES_PER_REQUEST`
 * of them, duplicates removed. Null when the body is not a report of the
 * declared format at all; an empty list when it is one with nothing to log
 * (a Reporting API batch can carry other report types, such as deprecations).
 */
export function summariseReports(format: ReportFormat, body: unknown): ViolationSummary[] | null {
  let summaries: ViolationSummary[]

  if (format === 'report-uri') {
    if (!isRecord(body) || !isRecord(body['csp-report'])) return null
    summaries = [fromReportUri(body['csp-report'])]
  } else {
    if (!Array.isArray(body)) return null
    summaries = body
      .slice(0, 100)
      .filter((report): report is Record<string, unknown> => isRecord(report) && report.type === 'csp-violation')
      .map((report) => report.body)
      .filter(isRecord)
      .map(fromReportingApi)
  }

  const seen = new Set<string>()
  return summaries
    .filter((summary) => {
      const line = formatSummary(summary)
      if (seen.has(line)) return false
      seen.add(line)
      return true
    })
    .slice(0, MAX_SUMMARIES_PER_REQUEST)
}

/** The log line: directive, blocked host, page host and disposition, every part from a closed set or a validated host. */
export function formatSummary({ directive, blocked, page, disposition }: ViolationSummary): string {
  return `[csp-report] ${disposition} ${directive} blocked=${blocked} page=${page}`
}
