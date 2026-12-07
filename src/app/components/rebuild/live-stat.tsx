'use client'

import { useEffect, useState, type ReactNode } from 'react'
import { formatStake } from '@/app/lib/network-stats/format'
import type { NetworkStats } from '@/app/lib/network-stats/read-network-stats'
import type { Locale } from '@/i18n/locales'

/**
 * A live staking figure (SPEC RB-22). Renders the fallback it is given, which
 * is in the static markup, and swaps in the current value once
 * `/api/network-stats/` answers. Any failure keeps the fallback.
 */

export type StatKind = 'total' | 'committee'

let shared: Promise<NetworkStats | null> | undefined

function isStats(value: unknown): value is NetworkStats {
  if (!value || typeof value !== 'object') return false
  const { stakeBackingElected, electedGuardians } = value as Record<string, unknown>
  return (
    typeof stakeBackingElected === 'number' &&
    stakeBackingElected > 0 &&
    Number.isFinite(stakeBackingElected) &&
    Number.isInteger(electedGuardians) &&
    (electedGuardians as number) > 0
  )
}

async function fetchStats(): Promise<NetworkStats | null> {
  try {
    const response = await fetch('/api/network-stats/')
    if (!response.ok) {
      console.warn(`[live-stat] /api/network-stats/ answered ${response.status}; keeping the fallback figures`)
      return null
    }
    const body: unknown = await response.json()
    if (isStats(body)) return body
    console.warn('[live-stat] /api/network-stats/ returned an unexpected body; keeping the fallback figures')
    return null
  } catch (err) {
    console.warn('[live-stat] /api/network-stats/ unreachable; keeping the fallback figures', err)
    return null
  }
}

/** One request per page however many figures it shows. */
function loadStats(): Promise<NetworkStats | null> {
  shared ??= fetchStats()
  return shared
}

/** Test hook: the next figure to mount fetches again. */
export function forgetNetworkStats() {
  shared = undefined
}

export function LiveStat({ kind, locale, children }: { kind: StatKind; locale: Locale; children: ReactNode }) {
  const [stats, setStats] = useState<NetworkStats | null>(null)

  useEffect(() => {
    let mounted = true
    loadStats().then((s) => {
      if (mounted) setStats(s)
    })
    return () => {
      mounted = false
    }
  }, [])

  if (!stats) return <span data-staking={kind}>{children}</span>
  const text = kind === 'total' ? formatStake(stats.stakeBackingElected, locale) : String(stats.electedGuardians)
  return (
    <span data-staking={kind} data-staking-live="true">
      {text}
    </span>
  )
}
