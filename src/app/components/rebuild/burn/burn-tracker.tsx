'use client'

import { useEffect, useRef } from 'react'
import { mountBurnTracker } from './burn-app'
import { BURN_MARKUP } from './burn-markup'
import { BURN_CSS } from './burn-styles'

/**
 * The app's host and shadow root, as declarative shadow DOM: the browser builds
 * the shadow root while parsing, so the app has its full height before script
 * runs. Mounted client-side only, it arrived after the first paint and pushed
 * the footer down by the length of the page (CLS 0.93, SPEC RB-27 allows
 * 0.05). Constants only: the stylesheet and the reference's markup.
 */
export const BURN_SERVER_HOST = `<div id="bt-host"><template shadowrootmode="open"><style>${BURN_CSS}</style>${BURN_MARKUP}</template></div>`

/**
 * Where the burn tracker app mounts: it takes over the `#bt-host` rendered
 * here, or adds its own where there is none (see `burn-app.js`). Leaving the
 * page aborts the app: its poll, retries, requests, animation and listeners
 * stop, and the host goes.
 *
 * React leaves `dangerouslySetInnerHTML` alone while the string is unchanged,
 * so the host the app removes on teardown is not put back by a re-render. The
 * DOM after parsing is not the string (the template has become a shadow root),
 * hence `suppressHydrationWarning`.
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

  return <div ref={ref} dangerouslySetInnerHTML={{ __html: BURN_SERVER_HOST }} suppressHydrationWarning />
}
