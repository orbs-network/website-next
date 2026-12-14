import { loadDefaultJapaneseParser } from 'budoux'

/**
 * Line-break opportunities for the Japanese copy (SPEC RB-21).
 *
 * Japanese has no spaces, and the rebuild sets `word-break: keep-all` on
 * Japanese pages so the browser never breaks inside a word. Without hints that
 * would also mean never breaking at all, so this marks the phrase boundaries
 * with `<wbr>`: BudouX finds them, then two corrections apply.
 *
 *  - `keepTogether` words lose any break BudouX put inside them. BudouX
 *    splits 機関投資家 as 機関投|資家 every time it appears; the reference
 *    never does.
 *  - `segments` overrides one string outright, for a heading or a lead whose
 *    lines must match the reference. The value is the visible text with `|` at each
 *    break, and must otherwise equal the copy exactly.
 *
 * Runs when the strings are compiled, not in the browser: the breaks are part
 * of the generated messages, and BudouX is a dev dependency.
 */

export type LineBreakRules = {
  keepTogether: string[]
  /** namespace -> segment hash -> visible text with `|` at each break. */
  segments: Record<string, Record<string, string>>
}

const parser = loadDefaultJapaneseParser()

/**
 * Characters a line may already break after under `keep-all`: whitespace and
 * Japanese closing punctuation (UAX #14 classes CL and IS), so a hint there adds
 * bytes and nothing else.
 */
const FREE_BREAK_AFTER = /[\s、。，．）」』】〕〉》！？]/

const JAPANESE = /[぀-ヿ㐀-鿿]/

/** The text a reader sees, from a compiled ICU message: tags dropped, `''` unescaped. */
export function visibleText(message: string): string {
  return message.replace(/<\/?[a-z0-9]+>/gi, '').replace(/''/g, "'")
}

/** Offsets (in UTF-16 units of the visible text) where a line may break. */
export function phraseBreaks(text: string, rules: Pick<LineBreakRules, 'keepTogether'>): number[] {
  const breaks: number[] = []
  let at = 0
  for (const phrase of parser.parse(text).slice(0, -1)) {
    at += phrase.length
    breaks.push(at)
  }
  const blocked = new Set<number>()
  // An ICU argument (`{venueCount}`) is one value, not text: never break inside it.
  for (const { index, 0: arg } of text.matchAll(/\{\w+\}/g)) {
    for (let j = index + 1; j < index + arg.length; j++) blocked.add(j)
  }
  for (const word of rules.keepTogether) {
    for (let i = text.indexOf(word); i >= 0; i = text.indexOf(word, i + 1)) {
      for (let j = i + 1; j < i + word.length; j++) blocked.add(j)
    }
  }
  // Beside whitespace, or after closing punctuation, the browser breaks anyway.
  return breaks.filter((b) => !blocked.has(b) && !/\s/.test(text[b]) && !FREE_BREAK_AFTER.test(text[b - 1]))
}

/** Breaks marked with `|` in an override, checked against the copy it stands for. */
function overrideBreaks(text: string, override: string, where: string): number[] {
  if (override.replace(/\|/g, '') !== text) {
    throw new Error(`Line-break override ${where} does not match the copy:\n  ${override}\n  ${text}`)
  }
  const breaks: number[] = []
  let at = 0
  for (const part of override.split('|').slice(0, -1)) {
    at += part.length
    breaks.push(at)
  }
  return breaks
}

/**
 * Inserts `<wbr></wbr>` into an ICU message at visible-text offsets. Tags take
 * no width, so a break at a tag boundary goes before the tag; an escaped `''`
 * is one visible character.
 */
export function insertBreaks(message: string, breaks: number[]): string {
  const wanted = new Set(breaks)
  let out = ''
  let visible = 0
  let i = 0
  while (i < message.length) {
    if (message[i] === '<') {
      const end = message.indexOf('>', i)
      if (wanted.delete(visible)) out += '<wbr></wbr>'
      out += message.slice(i, end + 1)
      i = end + 1
      continue
    }
    if (wanted.delete(visible)) out += '<wbr></wbr>'
    const width = message.startsWith("''", i) ? 2 : 1
    out += message.slice(i, i + width)
    i += width
    visible++
  }
  if (wanted.size) throw new Error(`Break offsets ${[...wanted]} fall outside: ${message}`)
  return out
}

/**
 * Where the copy is not laid out as text: attributes (`aria-label`, `alt`),
 * the page title and description, which go into metadata, and script strings,
 * which are mostly labels and announcements and are short where they are seen.
 */
const NOT_WRAPPED = /^(attr:.*|title|desc|script|css)$/

/** Adds the Japanese break hints to one compiled message. */
export function breakJapanese(message: string, ns: string, hash: string, where: string, rules: LineBreakRules): string {
  const text = visibleText(message)
  if (NOT_WRAPPED.test(where) || !JAPANESE.test(text)) return message
  const override = rules.segments[ns]?.[hash]
  const breaks = override ? overrideBreaks(text, override, `${ns}.${hash}`) : phraseBreaks(text, rules)
  return insertBreaks(message, breaks)
}
