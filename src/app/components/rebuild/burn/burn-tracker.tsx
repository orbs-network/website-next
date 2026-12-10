'use client'

import { useEffect, useRef } from 'react'
import { mountBurnTracker } from './burn-app'

/**
 * Where the burn tracker app mounts, on the client: it adds its own `#bt-host`
 * with a shadow root (the reference does the same; nothing in it is
 * server-rendered). Leaving the page aborts the app: its poll, retries,
 * requests, animation and listeners stop, and the host goes (see `burn-app.js`).
 */
export function BurnTracker({ showAll, showLatest }: { showAll: string; showLatest: string }) {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const container = ref.current
    if (!container) return
    const teardown = new AbortController()
    mountBurnTracker(container, teardown.signal, { showAll, showLatest })
    return () => teardown.abort()
  }, [showAll, showLatest])

  return <div ref={ref} />
}
