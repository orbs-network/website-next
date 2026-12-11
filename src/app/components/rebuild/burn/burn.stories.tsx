import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { useEffect, useRef, useState } from 'react'
import { expect, userEvent, waitFor, within } from 'storybook/test'
import en from '@/i18n/messages/rebuild/en.json'
import { mountBurnTracker } from './burn-app'
import { BURN_SERVER_HOST, BurnTracker } from './burn-tracker'

const script = en.common.script

/**
 * Requests the app made to its API routes, counted by the stand-in `fetch`
 * below, and how many of them were aborted. `hang` holds each request open
 * until its signal aborts instead of failing it: before the headers, or after
 * them with the body stalled.
 */
const api: { calls: number; aborted: number; hang: false | 'headers' | 'body' } = { calls: 0, aborted: 0, hang: false }

/** The app's shadow root and its `.bt-root`, once mounted. */
function shadow(canvasElement: HTMLElement) {
  const root = canvasElement.querySelector('#bt-host')?.shadowRoot
  if (!root) throw new Error('no shadow root on #bt-host')
  const bt = root.querySelector('.bt-root')
  if (!bt) throw new Error('no .bt-root in the shadow root')
  return { root, bt }
}

/** The tracker, with a button that leaves it, as navigating away does. */
function Leavable() {
  const [here, setHere] = useState(true)
  return (
    <>
      <button type="button" onClick={() => setHere(false)}>
        Leave
      </button>
      {here && <BurnTracker showAll={script.burnShowAll} showLatest={script.burnShowLatest} />}
    </>
  )
}

/**
 * The burn tracker app in its shadow root. Its API routes do not exist here, so
 * `fetch` is stood in for: every request to them fails, which the app answers
 * by retrying with backoff, and that is what the teardown story counts.
 */
const meta = {
  title: 'Rebuild/Burn tracker',
  render: () => <BurnTracker showAll={script.burnShowAll} showLatest={script.burnShowLatest} />,
  parameters: { layout: 'fullscreen' },
  beforeEach: () => {
    const original = window.fetch
    api.calls = 0
    api.aborted = 0
    api.hang = false
    window.fetch = (input, init) => {
      if (String(input instanceof Request ? input.url : input).includes('/api/oip10-burn/')) {
        api.calls++
        if (!api.hang) return Promise.reject(new TypeError('stubbed: no API in Storybook'))
        const signal = init?.signal
        if (api.hang === 'body')
          return Promise.resolve(
            new Response(
              new ReadableStream({
                start: (body) =>
                  signal?.addEventListener('abort', () => {
                    api.aborted++
                    body.error(signal.reason)
                  }),
              })
            )
          )
        return new Promise((_, reject) =>
          signal?.addEventListener('abort', () => {
            api.aborted++
            reject(signal.reason)
          })
        )
      }
      return original(input, init)
    }
    return () => {
      window.fetch = original
    }
  },
} satisfies Meta<typeof BurnTracker>

export default meta
type Story = StoryObj<typeof meta>

/** It mounts into a shadow root, in English, with no second `<main>`; the theme follows `html.dark`. */
export const MountsAndFollowsTheTheme: Story = {
  play: async ({ canvasElement }) => {
    await waitFor(() => expect(shadow(canvasElement).root.querySelector('h1')?.textContent).toBe('ORBS Burn Tracker'))
    const { root, bt } = shadow(canvasElement)
    expect(root.querySelector('main')).toBeNull()
    // Rendered client-side, the template stays a template: the app replaces it with a host of its own.
    expect(canvasElement.querySelectorAll('#bt-host')).toHaveLength(1)
    expect(canvasElement.querySelector('template')).toBeNull()
    const html = document.documentElement
    const wasDark = html.classList.contains('dark')
    try {
      html.classList.add('dark')
      await waitFor(() => expect(bt.getAttribute('data-theme')).toBe('dark'))
      html.classList.remove('dark')
      await waitFor(() => expect(bt.hasAttribute('data-theme')).toBe(false))
    } finally {
      html.classList.toggle('dark', wasDark)
    }
  },
}

/** The shadow root the server-rendered page arrived with, before the app mounted. */
let parsedRoot: ShadowRoot | null = null

/** The page as the server sends it: the host parsed as HTML, which turns the template into a shadow root. */
function ServerRendered() {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const container = ref.current
    if (!container) return
    container.setHTMLUnsafe(BURN_SERVER_HOST)
    parsedRoot = container.querySelector('#bt-host')?.shadowRoot ?? null
    const teardown = new AbortController()
    mountBurnTracker(container, teardown.signal, { showAll: script.burnShowAll, showLatest: script.burnShowLatest })
    return () => teardown.abort()
  }, [])
  return <div ref={ref} />
}

/**
 * The app takes over the shadow root the server rendered rather than adding
 * another, so the page has the app's height before script (SPEC RB-27, CLS).
 */
export const TakesOverTheServerRenderedRoot: Story = {
  render: () => <ServerRendered />,
  play: async ({ canvasElement }) => {
    await waitFor(() => expect(shadow(canvasElement).bt.hasAttribute('lang')).toBe(true))
    expect(parsedRoot).not.toBeNull()
    expect(shadow(canvasElement).root).toBe(parsedRoot)
    expect(canvasElement.querySelectorAll('#bt-host')).toHaveLength(1)
    expect(shadow(canvasElement).root.querySelector('h1')?.textContent).toBe('ORBS Burn Tracker')
  },
}

/** The language is the page's: a Japanese document gets the Japanese app. */
export const FollowsThePageLanguage: Story = {
  beforeEach: () => {
    const html = document.documentElement
    const was = html.lang
    html.lang = 'ja'
    return () => {
      html.lang = was
    }
  },
  play: async ({ canvasElement }) => {
    await waitFor(() =>
      expect(shadow(canvasElement).root.querySelector('h1')?.textContent).toBe('ORBS バーントラッカー')
    )
    expect(shadow(canvasElement).bt.getAttribute('lang')).toBe('ja')
  },
}

/**
 * Leaving the page stops the app: no retry, poll or request after it, and
 * neither its host nor the globals it publishes stay behind.
 */
export const StopsWhenLeft: Story = {
  render: () => <Leavable />,
  play: async ({ canvasElement }) => {
    // A retry proves the app keeps asking while it is mounted.
    await waitFor(() => expect(api.calls).toBeGreaterThan(1), { timeout: 3000 })
    expect(canvasElement.querySelectorAll('#bt-host')).toHaveLength(1)
    expect('OIP10I18N' in window).toBe(true)
    await userEvent.click(within(canvasElement).getByRole('button', { name: 'Leave' }))
    const atLeave = api.calls
    expect(canvasElement.querySelector('#bt-host')).toBeNull()
    expect('OIP10I18N' in window).toBe(false)
    // Past the app's next two backoffs (0.8s and 1.6s).
    await new Promise((resolve) => window.setTimeout(resolve, 2600))
    expect(api.calls).toBe(atLeave)
  },
}

/** A request still waiting when the page is left is aborted, not left running. */
export const AbortsARequestInFlight: Story = {
  render: () => <Leavable />,
  beforeEach: () => {
    api.hang = 'headers'
  },
  play: async ({ canvasElement }) => {
    await waitFor(() => expect(api.calls).toBeGreaterThan(0), { timeout: 3000 })
    const inFlight = api.calls
    await userEvent.click(within(canvasElement).getByRole('button', { name: 'Leave' }))
    await waitFor(() => expect(api.aborted).toBe(inFlight))
  },
}

/** The same where `AbortSignal.any` is missing (Safari before 17.4): the app's requests carry their own signal. */
export const AbortsARequestInFlightWithoutAny: Story = {
  ...AbortsARequestInFlight,
  beforeEach: () => {
    api.hang = 'headers'
    return withoutAny()
  },
}

/** A response whose body is still arriving is aborted too: the headers are not the end of a request. */
export const AbortsAStalledBody: Story = {
  ...AbortsARequestInFlight,
  beforeEach: () => {
    api.hang = 'body'
  },
}

/** The same without `AbortSignal.any`. */
export const AbortsAStalledBodyWithoutAny: Story = {
  ...AbortsARequestInFlight,
  beforeEach: () => {
    api.hang = 'body'
    return withoutAny()
  },
}

/** Removes `AbortSignal.any` for a story, as in Safari before 17.4; returns the restore. */
function withoutAny() {
  const any = Object.getOwnPropertyDescriptor(AbortSignal, 'any')
  Reflect.deleteProperty(AbortSignal, 'any')
  return () => {
    if (any) Object.defineProperty(AbortSignal, 'any', any)
  }
}
