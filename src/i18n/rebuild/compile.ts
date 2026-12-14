/**
 * Compiles the rebuild's string catalogs into next-intl messages.
 *
 * The source is the Orbs hand-off (`source/<page>.json`): every segment is keyed
 * by a stable hash of its English text and carries `en`, `ko` and `ja` as HTML
 * fragments. That copy is final and reviewed by native speakers, so this file
 * never changes a word. It only changes the encoding:
 *
 *  - Inline markup becomes next-intl rich-text tags. ICU tags cannot carry
 *    attributes, so an element with attributes (`<a href>`, `<span class>`)
 *    becomes a numbered tag (`<t0>`) and its attributes go to a sidecar spec
 *    that the renderer reads (`rich.tsx`).
 *  - URLs are not copy (SPEC RB-20). Links to www.orbs.com and to the mockup's
 *    `.html` files become routes, rendered in the reader's locale; links to the
 *    temporary docs host become docs paths; the partner portal becomes a flag.
 *    The renderer builds the final URL from the constants in `app/lib/site.ts`.
 *  - HTML entities are decoded and apostrophes are escaped for ICU.
 *
 * Messages are grouped by page and named by `keys.json` (hash -> semantic key)
 * once a page is ported. Until then a segment is reachable as `_<hash>`.
 *
 * Pure and dependency-free so `scripts/rebuild-strings.mjs` can run it under
 * Node's type stripping and the tests can call it in-process.
 */

export const LOCALES = ['en', 'ko', 'ja'] as const
export type RbLocale = (typeof LOCALES)[number]

export type Segment = { en: string; ko: string; ja: string; where: string; selector?: string }
export type SourceFile = {
  segments: Record<string, Segment>
  /** Text the reference builds in script: toasts, toggled labels, widget states. */
  js?: Record<string, Segment>
  /** Text the reference injects with CSS `content:`; the port moves it into markup. */
  css?: Record<string, Segment>
}

/**
 * Every string in a catalog file: markup segments, then script and CSS text.
 * They share one hash space, so a string in two sections must say the same
 * thing in each ("Switch to dark mode" is both an attribute and a script
 * label); anything else would make one key mean two texts.
 */
export function allSegments(source: SourceFile): [string, Segment][] {
  const all = new Map(Object.entries(source.segments))
  for (const section of [source.js, source.css]) {
    for (const [hash, segment] of Object.entries(section ?? {})) {
      const seen = all.get(hash)
      if (seen && LOCALES.some((l) => seen[l] !== segment[l])) {
        throw new Error(`Catalog hash ${hash} has different text in two sections`)
      }
      if (!seen) all.set(hash, segment)
    }
  }
  return [...all]
}

export type LinkTarget = { route: string } | { docs: string } | { portal: true } | { href: string }

export type TagSpec =
  | { kind: 'link'; to: LinkTarget; className?: string }
  | { kind: 'el'; el: 'span' | 'i'; className?: string; ariaLabel?: string; role?: string; ariaHidden?: true }
  | { kind: 'staking' }
  | { kind: 'img'; src: string }

/** Tags that need no spec: rendered by name. */
export const PLAIN_TAGS = ['b', 'em', 'span', 'br', 'wbr'] as const
const VOID = new Set(['br', 'wbr', 'img'])

export const CANONICAL_HOST = 'www.orbs.com'
export const TEMP_DOCS_HOST = 'ornate-babka-2c796a.netlify.app'
export const PORTAL_HOST = 'launch.orbs.network'

/**
 * Site pages that have moved since the hand-off's copy was written (each is a
 * permanent redirect in `src/lib/redirects.ts`). A link to the old URL goes
 * straight to the new page: through the redirect, a Korean or Japanese reader
 * would land on the English page, because the old one was English only.
 */
export const MOVED_ROUTES: Readonly<Record<string, string>> = { '/governance-blog/': '/governance/' }

/** One page's messages for one locale: key -> ICU message. */
export type PageMessages = Record<string, string>
/** Specs for one locale: page -> key -> tag -> spec. */
export type TagSpecs = Record<string, Record<string, Record<string, TagSpec>>>

export type Compiled = {
  messages: Record<RbLocale, Record<string, PageMessages>>
  tags: Record<RbLocale, TagSpecs>
}

const NAMED_ENTITIES: Record<string, string> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: ' ',
  middot: '·',
  rarr: '→',
  larr: '←',
  hellip: '…',
  ge: '≥',
  le: '≤',
  ndash: '–',
  mdash: '—',
}

export function decodeEntities(text: string): string {
  return text.replace(/&(#x[0-9a-f]+|#[0-9]+|[a-z]+);/gi, (whole, body: string) => {
    if (body[0] === '#') {
      const code = body[1] === 'x' || body[1] === 'X' ? parseInt(body.slice(2), 16) : parseInt(body.slice(1), 10)
      return String.fromCodePoint(code)
    }
    const named = NAMED_ENTITIES[body.toLowerCase()]
    if (named === undefined) throw new Error(`Unknown HTML entity ${whole}`)
    return named
  })
}

/** ICU treats `'` as a quote character and `{` `}` `<` as syntax. */
function escapeIcu(text: string): string {
  if (/[{}]/.test(text)) throw new Error(`Braces in copy need an ICU quoting rule: ${text}`)
  return text.replace(/'/g, "''")
}

/**
 * The counts copy may carry as `{name}`, filled at render time from the
 * integration inventory (`INTEGRATION_COUNTS` in `integrations.ts`, passed by
 * `rich.tsx`), so a venue or chain count cannot drift from the list it counts.
 * Any other brace in copy still throws.
 */
export const COPY_ARGUMENTS = ['venueCount', 'chainCount', 'perpsVenueCount', 'perpsChainCount'] as const

const COPY_ARGUMENT = new RegExp(`(\\{(?:${COPY_ARGUMENTS.join('|')})\\})`)

/** Copy text: the known count arguments pass through as ICU arguments, everything else is escaped. */
function copyText(text: string): string {
  return text
    .split(COPY_ARGUMENT)
    .map((part, i) => (i % 2 ? part : escapeIcu(part)))
    .join('')
}

/**
 * Script text (`where: "script"`): plain text whose `{name}` placeholders the
 * reference fills in at run time. They become ICU arguments; everything else
 * is escaped as copy.
 */
export function compileScript(text: string): string {
  const plain = decodeEntities(text)
  if (/<[a-z/]/i.test(plain)) throw new Error(`Markup in script text: ${text}`)
  return plain
    .split(/(\{\w+\})/)
    .map((part, i) => (i % 2 ? part : escapeIcu(part)))
    .join('')
}

function parseAttrs(raw: string): Record<string, string | true> {
  const attrs: Record<string, string | true> = {}
  for (const m of raw.matchAll(/([a-z-]+)(?:="([^"]*)")?/gi)) attrs[m[1].toLowerCase()] = m[2] ?? true
  return attrs
}

function str(value: string | true | undefined): string | undefined {
  return typeof value === 'string' ? value : undefined
}

export function linkTarget(href: string): LinkTarget {
  if (/^[a-z0-9-]+\.html(#.*)?$/i.test(href)) {
    const [file, hash = ''] = href.split('#')
    const page = file.replace(/\.html$/, '')
    return { route: (page === 'index' ? '/' : `/${page}/`) + (hash ? `#${hash}` : '') }
  }
  let url: URL
  try {
    url = new URL(href)
  } catch {
    throw new Error(`Unrecognised link in copy: ${href}`)
  }
  if (url.host === CANONICAL_HOST) return { route: (MOVED_ROUTES[url.pathname] ?? url.pathname) + url.hash }
  if (url.host === TEMP_DOCS_HOST) return { docs: url.pathname.replace(/\/$/, '') || '/' }
  if (url.host === PORTAL_HOST) {
    if (url.pathname !== '/' || url.search || url.hash) throw new Error(`Portal links are root only: ${href}`)
    return { portal: true }
  }
  return { href }
}

function specFor(tag: string, attrs: Record<string, string | true>): TagSpec {
  const className = str(attrs.class)
  if (tag === 'a') {
    const href = str(attrs.href)
    if (!href) throw new Error('Link without href in copy')
    return { kind: 'link', to: linkTarget(href), ...(className && { className }) }
  }
  if (tag === 'img') {
    const src = str(attrs.src)
    if (!src) throw new Error('Image without src in copy')
    return { kind: 'img', src }
  }
  if (tag === 'span' && str(attrs['data-staking']) === 'total') return { kind: 'staking' }
  if (tag === 'span' || tag === 'i') {
    const spec: TagSpec = { kind: 'el', el: tag }
    if (className) spec.className = className
    const label = str(attrs['aria-label'])
    if (label) spec.ariaLabel = decodeEntities(label)
    const role = str(attrs.role)
    if (role) spec.role = role
    if (attrs['aria-hidden'] === 'true') spec.ariaHidden = true
    return spec
  }
  throw new Error(`Unsupported element <${tag}> with attributes in copy`)
}

/**
 * Converts one HTML fragment to an ICU message plus the specs for its
 * attributed tags. Throws on anything it does not understand: a silent
 * mis-encoding would ship as visible markup or lost copy.
 */
export function compileFragment(html: string): { message: string; tags: Record<string, TagSpec> } {
  const tags: Record<string, TagSpec> = {}
  const stack: { tag: string; name: string }[] = []
  let out = ''
  let next = 0
  let last = 0
  const tagRe = /<(\/?)([a-z0-9]+)((?:\s[^>]*?)?)\s*(\/?)>/gi
  for (const m of html.matchAll(tagRe)) {
    out += copyText(decodeEntities(html.slice(last, m.index)))
    last = m.index + m[0].length
    const closing = m[1] === '/'
    const tag = m[2].toLowerCase()
    const rawAttrs = m[3].trim()
    if (closing) {
      const open = stack.pop()
      if (!open || open.tag !== tag) throw new Error(`Mismatched </${tag}> in: ${html}`)
      out += `</${open.name}>`
      continue
    }
    let name: string
    if (!rawAttrs && (PLAIN_TAGS as readonly string[]).includes(tag)) name = tag
    else {
      name = `t${next++}`
      tags[name] = specFor(tag, parseAttrs(rawAttrs))
    }
    if (VOID.has(tag)) out += `<${name}></${name}>`
    else {
      out += `<${name}>`
      stack.push({ tag, name })
    }
  }
  if (stack.length) throw new Error(`Unclosed <${stack[stack.length - 1].tag}> in: ${html}`)
  out += copyText(decodeEntities(html.slice(last)))
  return { message: out, tags }
}

/** `_common` is the shared header, footer and closing copy; `index` is the home page. */
export function namespaceFor(file: string): string {
  const page = file.replace(/\.json$/, '')
  if (page === '_common') return 'common'
  if (page === 'index') return 'home'
  return page
}

/**
 * Post-processes one locale's compiled message, e.g. adding Japanese line-break
 * hints (`linebreak.ts`). Passed in so this module stays dependency-free.
 */
export type MessageTransform = (message: string, ns: string, hash: string, segment: Segment) => string

export function compile(
  sources: Record<string, SourceFile>,
  keys: Record<string, Record<string, string>>,
  transforms: Partial<Record<RbLocale, MessageTransform>> = {}
): Compiled {
  const messages = { en: {}, ko: {}, ja: {} } as Compiled['messages']
  const tags = { en: {}, ko: {}, ja: {} } as Compiled['tags']
  for (const [file, source] of Object.entries(sources)) {
    const ns = namespaceFor(file)
    const named = keys[ns] ?? {}
    const segments = allSegments(source)
    const hashes = new Set(segments.map(([hash]) => hash))
    for (const hash of Object.keys(named)) {
      if (!hashes.has(hash)) throw new Error(`keys.json names ${ns}.${hash}, which is not in the catalog`)
    }
    const seen = new Set<string>()
    for (const [hash, segment] of segments) {
      const key = named[hash] ?? `_${hash}`
      if (seen.has(key)) throw new Error(`Duplicate message key ${ns}.${key}`)
      seen.add(key)
      for (const locale of LOCALES) {
        const { message, tags: specs } =
          segment.where === 'script'
            ? { message: compileScript(segment[locale]), tags: {} }
            : compileFragment(segment[locale])
        const transform = transforms[locale]
        ;(messages[locale][ns] ??= {})[key] = transform ? transform(message, ns, hash, segment) : message
        if (Object.keys(specs).length) (tags[locale][ns] ??= {})[key] = specs
      }
    }
  }
  return { messages, tags }
}

/** next-intl wants nested objects; semantic keys use dots for nesting. */
export function nest(flat: Record<string, string>): Record<string, unknown> {
  const root: Record<string, unknown> = {}
  for (const [key, value] of Object.entries(flat).sort(([a], [b]) => a.localeCompare(b))) {
    const parts = key.split('.')
    let node = root
    for (const part of parts.slice(0, -1)) {
      const child = node[part]
      if (typeof child === 'string') throw new Error(`Key ${key} nests under a message`)
      node = (node[part] ??= {}) as Record<string, unknown>
    }
    const leaf = parts[parts.length - 1]
    if (leaf in node) throw new Error(`Key ${key} collides with a group`)
    node[leaf] = value
  }
  return root
}
