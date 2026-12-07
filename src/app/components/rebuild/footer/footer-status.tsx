'use client'

import { useEffect, useState } from 'react'
import type { NetworkStatus } from '@/app/lib/network-status/read-network-status'
import { ExternalIcon } from './external-icon'

/**
 * The legal row's "Network status: Live" line (SPEC RB-04), read from
 * `/api/network-status/`.
 *
 * The reference hardcodes the green dot. This shows it only when the network's
 * own status service says it is good, and renders nothing otherwise: before a
 * reading, when there is none, and when the network is degraded. The copy has
 * no words for a degraded state, and a dot that says so in colour alone would
 * be invisible to a screen reader. The Network column's Status link stays
 * either way.
 *
 * The 500 KB status feed is read and cached on the server by the route; the
 * browser gets about thirty bytes.
 */
export function FooterStatus({ href, label, lang }: { href: string; label: string; lang?: string }) {
  const [status, setStatus] = useState<NetworkStatus | null>(null)

  useEffect(() => {
    let cancelled = false
    // The trailing slash matters: with `trailingSlash: true` the slashless form
    // 308s here, which `fetch` follows silently at the cost of a round trip.
    fetch('/api/network-status/')
      .then((response) => (response.ok ? response.json() : null))
      .then((body: { status?: unknown } | null) => {
        if (!cancelled && (body?.status === 'good' || body?.status === 'degraded')) setStatus(body.status)
      })
      .catch((error: unknown) => {
        // Offline, or the route answered 503: there is nothing true to show.
        console.warn('[footer-status] no network status reading', error)
      })
    return () => {
      cancelled = true
    }
  }, [])

  if (status !== 'good') return null

  return (
    <li>
      <a className="rb-ft-status" href={href} target="_blank" rel="noopener" lang={lang}>
        <i aria-hidden="true" />
        {label}
        <ExternalIcon />
      </a>
    </li>
  )
}
