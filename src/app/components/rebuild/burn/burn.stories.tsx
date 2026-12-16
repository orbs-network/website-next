import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { useEffect, useRef, useState } from 'react'
import { expect, userEvent, waitFor, within } from 'storybook/test'
import en from '@/i18n/messages/rebuild/en.json'
import { mountBurnTracker } from './burn-app'
import type { Locale } from '@/i18n/locales'
import { BURN_DICT } from './burn-dict'
import { burnServerHost, BurnTracker } from './burn-tracker'

const script = en.common.script

/**
 * Requests the app made to its API routes, counted by the stand-in `fetch`
 * below, and how many of them were aborted. `hang` holds each request open
 * until its signal aborts instead of failing it: before the headers, or after
 * them with the body stalled.
 */
const api: {
  calls: number
  aborted: number
  hang: false | 'headers' | 'body'
  /** Answers a request with this JSON instead of failing it, where it returns one. */
  serve: ((url: string, body: unknown) => unknown) | null
} = { calls: 0, aborted: 0, hang: false, serve: null }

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
      {here && <BurnTracker locale="en" older={script.burnOlder} />}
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
  render: () => <BurnTracker locale="en" older={script.burnOlder} />,
  parameters: { layout: 'fullscreen' },
  beforeEach: () => {
    const original = window.fetch
    api.calls = 0
    api.aborted = 0
    api.hang = false
    api.serve = null
    window.fetch = (input, init) => {
      const url = String(input instanceof Request ? input.url : input)
      if (url.includes('/api/oip10-burn/')) {
        api.calls++
        const served = api.serve?.(url, typeof init?.body === 'string' ? JSON.parse(init.body) : undefined)
        if (served !== undefined) return Promise.resolve(Response.json(served))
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
/** Its text, labels and language, as parsed, and again once the app has mounted. */
let parsedCopy: string[] = []
let mountedCopy: string[] = []

/** Every string the app's dictionary pass writes: `data-i18n` text, `data-i18n-aria` labels, the flow step, `lang`. */
function copyOf(root: ShadowRoot): string[] {
  const text = [...root.querySelectorAll('[data-i18n], #fstep')].map((el) => el.textContent ?? '')
  const labels = [...root.querySelectorAll('[data-i18n-aria]')].map((el) => el.getAttribute('aria-label') ?? '')
  return [root.querySelector('.bt-root')?.getAttribute('lang') ?? '', ...text, ...labels]
}

/** The page as the server sends it: the host parsed as HTML, which turns the template into a shadow root. */
function ServerRendered({ locale }: { locale: Locale }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const container = ref.current
    if (!container) return
    container.setHTMLUnsafe(burnServerHost(locale))
    parsedRoot = container.querySelector('#bt-host')?.shadowRoot ?? null
    parsedCopy = parsedRoot ? copyOf(parsedRoot) : []
    const teardown = new AbortController()
    mountBurnTracker(container, teardown.signal, { older: script.burnOlder })
    // The dictionary pass is synchronous; the first response, which rewrites the block line, is not.
    mountedCopy = parsedRoot ? copyOf(parsedRoot) : []
    return () => teardown.abort()
  }, [locale])
  return <div ref={ref} />
}

/** Sets `<html lang>` for a story, as the locale's layout does; returns the restore. */
function pageLang(lang: string) {
  return () => {
    const html = document.documentElement
    const was = html.lang
    html.lang = lang
    return () => {
      html.lang = was
    }
  }
}

/**
 * The app takes over the shadow root the server rendered rather than adding
 * another, so the page has the app's height before script (SPEC RB-27, CLS).
 */
export const TakesOverTheServerRenderedRoot: Story = {
  render: () => <ServerRendered locale="en" />,
  beforeEach: pageLang('en'),
  play: async ({ canvasElement }) => {
    await waitFor(() => expect(shadow(canvasElement).bt.hasAttribute('lang')).toBe(true))
    expect(parsedRoot).not.toBeNull()
    expect(shadow(canvasElement).root).toBe(parsedRoot)
    expect(canvasElement.querySelectorAll('#bt-host')).toHaveLength(1)
    expect(shadow(canvasElement).root.querySelector('h1')?.textContent).toBe('ORBS Burn Tracker')
    expect(mountedCopy).toEqual(parsedCopy)
  },
}

/**
 * The server renders the page's language, so a Korean or Japanese page does
 * not paint in English and then change when the app mounts.
 */
const rendersItsLanguage = (locale: Locale): Story => ({
  render: () => <ServerRendered locale={locale} />,
  beforeEach: pageLang(locale),
  play: async () => {
    await waitFor(() => expect(parsedRoot).not.toBeNull())
    expect(parsedRoot?.querySelector('h1')?.textContent).toBe(BURN_DICT[locale].title)
    expect(parsedCopy[0]).toBe(locale)
    expect(mountedCopy).toEqual(parsedCopy)
  },
})
export const RendersKoreanBeforeMount = rendersItsLanguage('ko')
export const RendersJapaneseBeforeMount = rendersItsLanguage('ja')

/** The tracker's `.bt-root`, parsed in a page of its own with `<html class>` set as next-themes sets it. */
async function parsedInPage(canvasElement: HTMLElement, htmlClass: string) {
  const frame = document.createElement('iframe')
  frame.srcdoc = `<!doctype html><html lang="en" class="${htmlClass}"><body>${burnServerHost('en')}</body></html>`
  const loaded = new Promise((resolve) => frame.addEventListener('load', resolve, { once: true }))
  canvasElement.append(frame)
  await loaded
  const bt = frame.contentDocument?.querySelector('#bt-host')?.shadowRoot?.querySelector('.bt-root')
  if (!bt) throw new Error('no server-rendered .bt-root in the frame')
  return bt
}

/**
 * A dark-mode visitor gets the dark tracker from the first paint: the
 * stylesheet's dark rules key on `data-theme`, which the server-rendered page
 * sets while parsing, before any app script.
 */
export const ParsesInTheDocumentTheme: Story = {
  render: () => <div />,
  play: async ({ canvasElement }) => {
    expect((await parsedInPage(canvasElement, 'dark')).getAttribute('data-theme')).toBe('dark')
    expect((await parsedInPage(canvasElement, 'light')).hasAttribute('data-theme')).toBe(false)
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

/** A burn log at `block`, as the history route and `eth_getLogs` return it. */
function burnAt(block: number, orbs: number) {
  const word = (n: bigint) => '0x' + n.toString(16).padStart(64, '0')
  return {
    transactionHash: word(BigInt(block)),
    blockNumber: '0x' + block.toString(16),
    logIndex: '0x0',
    data: word(BigInt(orbs) * BigInt(10) ** BigInt(18)),
  }
}

/**
 * The history shows the last four weeks of burns and folds the rest into an
 * "Older burns (N)" row, which opens and closes them. Block numbers take the
 * locale's thousands separators.
 */
export const FoldsBurnsOlderThanFourWeeks: Story = {
  beforeEach: () => {
    const head = 26_480_000
    const now = Date.now()
    const logs = [burnAt(26_471_000, 10), burnAt(26_472_000, 20), burnAt(26_479_000, 30)]
    const ts = Object.fromEntries(
      logs.map((l, i) => [l.blockNumber, [now - 60 * 864e5, now - 35 * 864e5, now - 2 * 864e5][i]])
    )
    api.serve = (url, body) => {
      if (url.includes('/history/')) return { head, logs, ts }
      const method = (body as { method?: string } | undefined)?.method
      if (method === 'eth_blockNumber') return { jsonrpc: '2.0', id: 1, result: '0x' + head.toString(16) }
      if (method === 'eth_call') return { jsonrpc: '2.0', id: 1, result: '0x' + '0'.repeat(63) + '1' }
      if (method === 'eth_getLogs') return { jsonrpc: '2.0', id: 1, result: [] }
      return undefined
    }
  },
  play: async ({ canvasElement }) => {
    const root = () => shadow(canvasElement).root
    await waitFor(() => expect(root().querySelector<HTMLElement>('#more')?.hidden).toBe(false), { timeout: 5000 })
    const button = root().querySelector<HTMLButtonElement>('#morebtn')
    const older = root().querySelector<HTMLElement>('#older')
    if (!button || !older) throw new Error('no older-burns row')
    expect(root().querySelectorAll('#rows tr')).toHaveLength(1)
    expect(button.textContent).toBe('Older burns (2)')
    expect(button.getAttribute('aria-expanded')).toBe('false')
    expect(older.hidden).toBe(true)
    expect(root().querySelector('#rows td[data-l="Block"]')?.textContent).toBe('26,479,000')
    await userEvent.click(button)
    expect(button.getAttribute('aria-expanded')).toBe('true')
    expect(older.hidden).toBe(false)
    expect(older.querySelectorAll('tr')).toHaveLength(2)
    await userEvent.click(button)
    expect(older.hidden).toBe(true)
  },
}

/**
 * The server's history can be minutes old, so the first read rescans its
 * unfinalised blocks: a burn it holds that a reorg has since removed is
 * dropped, as the full browser scan would never have found it.
 */
export const RescansTheServerHistorysUnfinalisedBlocks: Story = {
  beforeEach: () => {
    const head = 26_480_000
    const now = Date.now()
    const logs = [burnAt(26_479_000, 30), burnAt(head - 15, 40)]
    const ts = { [logs[0].blockNumber]: now - 2 * 864e5, [logs[1].blockNumber]: now - 864e5 }
    api.serve = (url, body) => {
      if (url.includes('/history/')) return { head, logs, ts }
      const method = (body as { method?: string } | undefined)?.method
      if (method === 'eth_blockNumber') return { jsonrpc: '2.0', id: 1, result: '0x' + head.toString(16) }
      if (method === 'eth_call') return { jsonrpc: '2.0', id: 1, result: '0x' + '0'.repeat(63) + '1' }
      // The chain no longer has the burn at head - 15.
      if (method === 'eth_getLogs') return { jsonrpc: '2.0', id: 1, result: [] }
      return undefined
    }
  },
  play: async ({ canvasElement }) => {
    const blocks = () =>
      [...shadow(canvasElement).root.querySelectorAll('#rows td[data-l="Block"]')].map((td) => td.textContent)
    await waitFor(() => expect(blocks()).not.toHaveLength(0), { timeout: 5000 })
    expect(blocks()).toEqual(['26,479,000'])
  },
}

/** Each metric card's height, rounded to the pixel. */
const cardHeights = (root: ShadowRoot) =>
  [...root.querySelectorAll('.stat')].map((s) => Math.round(s.getBoundingClientRect().height))

/**
 * While loading, the metric cards hold skeleton bars; when the API cannot be
 * reached they say so, at the same heights, and the pricing week's empty chart
 * becomes a one-line "Price chart unavailable" (design QA, 16 Dec).
 */
export const KeepsItsShapeWhenDataIsUnavailable: Story = {
  play: async ({ canvasElement }) => {
    await waitFor(() => expect(shadow(canvasElement).bt.hasAttribute('lang')).toBe(true))
    const { root, bt } = shadow(canvasElement)
    expect(bt.getAttribute('data-chain')).toBe('loading')
    const val = root.querySelector<HTMLElement>('#pool')
    const card = val?.closest<HTMLElement>('.val')
    if (!val || !card) throw new Error('no pool value')
    // The placeholder text is hidden behind a skeleton bar.
    expect(getComputedStyle(card).color).toBe('rgba(0, 0, 0, 0)')
    expect(getComputedStyle(card, '::after').content).not.toBe('none')
    const loading = cardHeights(root)
    await waitFor(() => expect(bt.getAttribute('data-price')).toBe('error'), { timeout: 5000 })
    // The chain reads retry with backoff before they give up.
    await waitFor(() => expect(bt.getAttribute('data-chain')).toBe('error'), { timeout: 15000 })
    expect(val.textContent).toBe(BURN_DICT.en.unavail)
    expect(cardHeights(root)).toEqual(loading)
    const strip = root.querySelector<HTMLElement>('#chartna')
    expect(strip && getComputedStyle(strip).display).toBe('flex')
    expect(strip?.textContent).toBe(BURN_DICT.en.chartNa)
    expect(getComputedStyle(root.querySelector('#chart') as Element).display).toBe('none')
    expect(root.querySelector('figure.chart')?.getBoundingClientRect().height).toBeLessThan(80)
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
