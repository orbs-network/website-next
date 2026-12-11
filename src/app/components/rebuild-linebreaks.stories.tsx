import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { createTranslator } from 'next-intl'
import { expect } from 'storybook/test'
import ja from '@/i18n/messages/rebuild/ja.json'
import keys from '@/i18n/rebuild/keys.json'
import rules from '@/i18n/rebuild/linebreaks.json'
import type { SourceFile } from '@/i18n/rebuild/compile'
import { namespaceFor } from '@/i18n/rebuild/compile'
import { richTags } from '@/i18n/rebuild/rich'

/**
 * Japanese line breaking on rebuilt pages (SPEC RB-21), in a real layout.
 *
 * The node tests check where the `<wbr>` hints go. This checks what a reader
 * sees: with `keep-all` applied inside `.rb`, the words BudouX is not trusted
 * with stay on one line in every message that contains them, down to the
 * 390px phone, at the size each element has there. Headings are where the
 * fewest characters fit.
 *
 * 390 rather than 320 because the acceptance criteria say 390, and because
 * the reference itself splits a word at 320: the dPERPS hero heading has a
 * nine-character phrase wider than the column at 36.8px, and wraps as
 * 無期限先物取引 / 所を開設. That one is for the dPERPS page to size, not for the
 * break rules to paper over.
 */

const meta = {
  title: 'Foundations/RebuildLineBreaks',
  parameters: { layout: 'fullscreen' },
} satisfies Meta

export default meta
type Story = StoryObj<typeof meta>

type Tree = { [key: string]: string | Tree }

function entries(tree: Tree, path: string[] = []): { page: string; key: string; message: string }[] {
  return Object.entries(tree).flatMap(([k, v]) =>
    typeof v === 'string'
      ? [{ page: path[0], key: [...path.slice(1), k].join('.'), message: v }]
      : entries(v, [...path, k])
  )
}

const WORDS: string[] = rules.keepTogether

/** Element each segment sits in (`where` in the catalog), by namespace and key. */
const SOURCES = import.meta.glob('/src/i18n/rebuild/source/*.json', { eager: true, import: 'default' }) as Record<
  string,
  SourceFile
>
const NAMES = keys as Record<string, Record<string, string>>
const WHERE = new Map<string, string>()
for (const [path, source] of Object.entries(SOURCES)) {
  if (path.includes('_locale-overrides')) continue
  const ns = namespaceFor(path.split('/').pop()!)
  for (const [hash, segment] of Object.entries(source.segments)) {
    // A ported page's messages are named by keys.json; the rest keep their hash.
    WHERE.set(`${ns}.${NAMES[ns]?.[hash] ?? `_${hash}`}`, segment.where)
  }
}

/**
 * Font size at a 390px viewport, the phone width in the acceptance criteria.
 * h1 is the reference's Japanese hero rule (r25ja.css, min(2.6rem, 11.5vw));
 * h2 to h4 are their clamp minimums, which apply at that width.
 */
const SIZE: Record<string, number> = { h1: 41.6, h2: 32, h3: 20, h4: 16.8 }

const CASES = entries(ja as Tree)
  .filter(({ page, message }) => page && WORDS.some((w) => message.includes(w)))
  .map((c) => ({ ...c, where: WHERE.get(`${c.page}.${c.key}`) ?? '' }))
  .filter(({ where }) => !/^(attr:.*|title|desc)$/.test(where))

/** Top of the line each visible character sits on, in textContent order. */
function lineTops(el: HTMLElement): number[] {
  const tops: number[] = []
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT)
  const range = document.createRange()
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    for (let i = 0; i < (node.textContent ?? '').length; i++) {
      range.setStart(node, i)
      range.setEnd(node, i + 1)
      tops.push(Math.round(range.getClientRects()[0]?.top ?? NaN))
    }
  }
  return tops
}

function withLang<T>(lang: string, fn: () => T): T {
  const html = document.documentElement
  const was = html.lang
  html.lang = lang
  try {
    return fn()
  } finally {
    html.lang = was
  }
}

function Column({ width }: { width: number }) {
  return (
    <div className="rb" style={{ width }} data-testid="column">
      {CASES.map(({ page, key, message, where }) => {
        const t = createTranslator({ locale: 'ja', messages: { m: message } })
        return (
          <p key={`${page}.${key}`} data-id={`${page}.${key}`} style={{ fontSize: SIZE[where] ?? 16, lineHeight: 1.3 }}>
            {t.rich('m', richTags('ja', page, key))}
          </p>
        )
      })}
    </div>
  )
}

function splitWords(canvas: HTMLElement): string[] {
  const split: string[] = []
  for (const h of canvas.querySelectorAll<HTMLElement>('[data-id]')) {
    const text = h.textContent ?? ''
    const tops = lineTops(h)
    for (const word of WORDS) {
      for (let i = text.indexOf(word); i >= 0; i = text.indexOf(word, i + 1)) {
        if (new Set(tops.slice(i, i + word.length)).size > 1) split.push(`${h.dataset.id}: ${word}`)
      }
    }
  }
  return split
}

/** A 390px phone's column: the viewport less the reference's 24px gutters. */
export const KeepWordsWholeOnPhone: Story = {
  render: () => <Column width={342} />,
  play: async ({ canvasElement }) => {
    expect(CASES.length).toBeGreaterThan(20)
    expect(CASES.some((c) => c.where === 'h1')).toBe(true)
    withLang('ja', () => expect(splitWords(canvasElement)).toEqual([]))
  },
}

export const ScopedToRebuiltMarkup: Story = {
  render: () => (
    <div>
      <p data-testid="inside" className="rb">
        取引所
      </p>
      <p data-testid="outside">取引所</p>
    </div>
  ),
  play: async ({ canvasElement }) => {
    const inside = canvasElement.querySelector<HTMLElement>('[data-testid="inside"]')!
    const outside = canvasElement.querySelector<HTMLElement>('[data-testid="outside"]')!
    withLang('ja', () => {
      expect(getComputedStyle(inside).wordBreak).toBe('keep-all')
      expect(getComputedStyle(outside).wordBreak).toBe('normal')
    })
    withLang('ko', () => expect(getComputedStyle(inside).wordBreak).toBe('keep-all'))
    withLang('en', () => expect(getComputedStyle(inside).wordBreak).toBe('normal'))
  },
}

/**
 * Korean wraps as the reference's r19.css does: `overflow-wrap: break-word`,
 * not `anywhere`. The two differ in min-content width, so in a flex row
 * `anywhere` lets a long neighbour squeeze a short word until it breaks
 * mid-word. dSPOT's signing walkthrough at 320px is the case it was found in:
 * its 체결됨 badge was cut to 40px and wrapped. Pages not yet rebuilt keep
 * their own rule.
 */
export const KoreanWordsHoldInAFlexRow: Story = {
  render: () => (
    <main>
      <div className="rb" style={{ width: 270 }}>
        <div
          style={{ display: 'flex', gap: 12, alignItems: 'center', font: '500 12.5px monospace', padding: '0 18px' }}
        >
          <span>체결 6,018 USDC ≥ 서명된 최소 수령액 6,000</span>
          <b
            data-testid="badge"
            lang="ko"
            style={{ font: '600 11px sans-serif', letterSpacing: '0.12em', padding: '5px 9px' }}
          >
            체결됨
          </b>
        </div>
        <p data-testid="rebuilt" lang="ko">
          체결됨
        </p>
      </div>
      <p data-testid="legacy" lang="ko">
        체결됨
      </p>
    </main>
  ),
  play: async ({ canvasElement }) => {
    const get = (id: string) => canvasElement.querySelector<HTMLElement>(`[data-testid="${id}"]`)!
    withLang('ko', () => {
      expect(new Set(lineTops(get('badge'))).size).toBe(1)
      expect(getComputedStyle(get('rebuilt')).overflowWrap).toBe('break-word')
      expect(getComputedStyle(get('legacy')).overflowWrap).toBe('anywhere')
    })
  },
}
