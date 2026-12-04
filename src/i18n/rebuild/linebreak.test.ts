import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { breakJapanese, insertBreaks, phraseBreaks, visibleText, type LineBreakRules } from './linebreak'

const dir = join(process.cwd(), 'src/i18n/rebuild')
const rules: LineBreakRules = JSON.parse(readFileSync(join(dir, 'linebreaks.json'), 'utf8'))
const ja = JSON.parse(readFileSync(join(process.cwd(), 'src/i18n/messages/rebuild/ja.json'), 'utf8'))

const WBR = '<wbr></wbr>'

function messages(node: unknown): string[] {
  if (typeof node === 'string') return [node]
  return Object.values(node as Record<string, unknown>).flatMap(messages)
}
const all = messages(ja)

/**
 * Breaks between two kanji, where a wrong break splits a word. Every other
 * boundary BudouX finds touches kana, Latin or punctuation, which is where
 * Japanese phrases meet. These four are compound boundaries a reader would
 * also break at. A new one fails until someone reads it: add it here if it is
 * a real boundary, or the word to `keepTogether` in linebreaks.json if not.
 */
const KANJI_BREAKS = ['一部|対応', '時間|変動率', '毎年|支払', '毎週|分割']

describe('Japanese line breaks', () => {
  it('appear in the generated messages', () => {
    expect(all.filter((m) => m.includes(WBR)).length).toBeGreaterThan(500)
  })

  it('never split a keep-together word', () => {
    const split = all.flatMap((m) => {
      const text = m.replace(/<(?!\/?wbr>)\/?[a-z0-9]+>/gi, '')
      return rules.keepTogether.filter((word) =>
        [...word].slice(1).some((_, i) => text.includes(word.slice(0, i + 1) + WBR + word.slice(i + 1)))
      )
    })
    expect(split).toEqual([])
  })

  it('break between two kanji only at reviewed boundaries', () => {
    const found = new Set<string>()
    for (const m of all) {
      const text = m.replace(/<(?!\/?wbr>)\/?[a-z0-9]+>/gi, '')
      for (const [, a, b] of text.matchAll(/([㐀-鿿々]{1,3})<wbr><\/wbr>([㐀-鿿々]{1,3})/g)) {
        found.add(`${a}|${b}`)
      }
    }
    expect([...found].sort()).toEqual([...KANJI_BREAKS].sort())
  })

  it('leave Korean and English untouched', () => {
    for (const locale of ['en', 'ko']) {
      const text = readFileSync(join(process.cwd(), `src/i18n/messages/rebuild/${locale}.json`), 'utf8')
      expect(text).not.toContain(WBR)
    }
  })
})

describe('phraseBreaks', () => {
  it('keeps the listed words whole', () => {
    const text = '機関投資家向け'
    expect(phraseBreaks(text, { keepTogether: [] })).toContain(3)
    expect(phraseBreaks(text, { keepTogether: ['機関投資家'] })).not.toContain(3)
  })

  it('adds nothing where the browser can already break', () => {
    const text = 'Orbsは、オンチェーン取引 を支えます。'
    for (const b of phraseBreaks(text, { keepTogether: [] })) {
      expect(text[b]).not.toBe(' ')
      expect(text[b - 1]).not.toMatch(/[、。\s]/)
    }
  })
})

describe('insertBreaks', () => {
  it('counts visible characters, not tags or ICU escapes', () => {
    expect(insertBreaks("あ''い<b>うえ</b>お", [2, 3, 5])).toBe(`あ''${WBR}い${WBR}<b>うえ${WBR}</b>お`)
  })

  it('puts a break at a tag boundary before the tag', () => {
    expect(insertBreaks('あい<t0>う</t0>', [2])).toBe(`あい${WBR}<t0>う</t0>`)
  })

  it('refuses offsets past the end', () => {
    expect(() => insertBreaks('あい', [5])).toThrow(/outside/)
  })
})

describe('breakJapanese', () => {
  const none: LineBreakRules = { keepTogether: [], segments: {} }

  it('leaves messages with no Japanese alone', () => {
    expect(breakJapanese('dPERPS <b>API</b>', 'x', 'h', 'p', none)).toBe('dPERPS <b>API</b>')
  })

  it('leaves attributes and metadata alone', () => {
    for (const where of ['attr:aria-label', 'attr:alt', 'title', 'desc']) {
      expect(breakJapanese('無期限先物取引所を開設する', 'x', 'h', where, none)).not.toContain(WBR)
    }
    expect(breakJapanese('無期限先物取引所を開設する', 'x', 'h', 'a', none)).toContain(WBR)
  })

  it('uses an override verbatim', () => {
    const rules = { keepTogether: [], segments: { home: { h: 'パートナー|ポータル' } } }
    expect(breakJapanese('パートナーポータル', 'home', 'h', 'h2', rules)).toBe(`パートナー${WBR}ポータル`)
  })

  it('rejects an override whose text differs from the copy', () => {
    const rules = { keepTogether: [], segments: { home: { h: 'パートナー|ポータル開く' } } }
    expect(() => breakJapanese('パートナーポータル', 'home', 'h', 'h2', rules)).toThrow(/does not match/)
  })

  it('changes no visible text', () => {
    const message = "Orbsの<t0>分散型取引所</t0>は機関投資家向けです''"
    expect(visibleText(breakJapanese(message, 'x', 'h', 'p', rules))).toBe(visibleText(message))
  })
})
