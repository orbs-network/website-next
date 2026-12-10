'use client'

import { useEffect, useRef } from 'react'
import { mountBurnTracker } from './burn-app'

/**
 * The `#bt-host` element the burn tracker app mounts into, as a shadow root, on
 * the client (the reference does the same; nothing in it is server-rendered).
 * Leaving the page aborts the app: its poll, retries, animation and listeners
 * stop (see `burn-app.js`).
 */
export function BurnTracker({ showAll, showLatest }: { showAll: string; showLatest: string }) {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const host = ref.current
    if (!host) return
    const teardown = new AbortController()
    mountBurnTracker(host, teardown.signal, { showAll, showLatest })
    return () => teardown.abort()
  }, [showAll, showLatest])

  return <div id="bt-host" ref={ref} />
}
