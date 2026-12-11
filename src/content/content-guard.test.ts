import { readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { TEMP_DOCS_HOST } from '@/i18n/rebuild/compile'

/**
 * The rebuild's content guard, CI half (SPEC RB-28): nothing temporary,
 * internal or third-party that the spec forbids may sit in `src/` or `public/`.
 *
 * CI cannot build the site (no Contentful credentials), so the rendered HTML
 * is checked by `scripts/check-content.mjs` against a preview instead. This half
 * catches the same strings at the source, before a preview exists.
 *
 * Each exemption below is one file and one pattern, with the reason. A new hit
 * anywhere else fails, including in a file that is already exempt for a
 * different pattern.
 */

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')

const FORBIDDEN: readonly { name: string; pattern: RegExp }[] = [
  // The reference's research-notes feature. Nothing of it is ported.
  { name: 'data-research', pattern: /data-research/ },
  // An unresolved copy question from the hand-off.
  { name: '[CONFIRM', pattern: /\[CONFIRM/ },
  // Fonts come through `next/font`, self-hosted; RB-25 allows no third-party font host.
  { name: 'fonts.googleapis.com', pattern: /fonts\.googleapis\.com/ },
  // The reference's browser RPCs (RB-22 moved every chain read to the server).
  { name: 'publicnode', pattern: /publicnode/ },
  { name: 'drpc', pattern: /drpc/ },
  // Temporary hosts: the docs preview and Vercel deployments.
  { name: 'netlify.app', pattern: /netlify\.app/ },
  { name: 'vercel.app', pattern: /vercel\.app/ },
]

type Exemption = { file: string; name: string; why: string; strip: (text: string) => string }

/** Removes only the lines matching `line`, so the rest of the file is still scanned. */
const dropLines = (line: RegExp) => (text: string) =>
  text
    .split('\n')
    .filter((l) => !line.test(l))
    .join('\n')

const EXEMPT: readonly Exemption[] = [
  {
    file: 'src/app/lib/site.ts',
    name: 'netlify.app',
    why: 'DOCS_ORIGIN, the RB-23 constant every docs link is built from',
    strip: dropLines(/^export const DOCS_ORIGIN = /),
  },
  {
    file: 'src/i18n/rebuild/compile.ts',
    name: 'netlify.app',
    why: 'TEMP_DOCS_HOST, the RB-23 constant the string compiler recognises docs links by',
    strip: dropLines(/^export const TEMP_DOCS_HOST = /),
  },
  ...readdirSync(path.join(ROOT, 'src/i18n/rebuild/source')).map((name) => ({
    file: `src/i18n/rebuild/source/${name}`,
    name: 'netlify.app',
    // The hand-off copy, kept verbatim. The compiler turns every link on this
    // host into a docs link built from DOCS_ORIGIN, and `strings.test.ts`
    // fails if any compiled message still names a temporary host. Only this
    // exact host is exempt; another Netlify site in the copy still fails.
    why: 'frozen hand-off copy, rewritten to DOCS_ORIGIN by the string compiler',
    strip: (text: string) => text.replaceAll(`https://${TEMP_DOCS_HOST}`, ''),
  })),
  ...['publicnode', 'drpc'].map((name) => ({
    file: 'src/app/lib/network-stats/read-network-stats.ts',
    name,
    // RB-22 allows a public RPC with a fallback ON THE SERVER, behind rpcman.
    // What it forbids is the reader's browser calling one; the test below
    // keeps this module out of client code.
    why: 'server-side fallback RPCs for the staking route (RB-22)',
    strip: dropLines(/^  publicRpcs: \[/),
  })),
]

/** Not shipped, and they name these strings to assert their absence. */
const isTest = (file: string) => /\.test\.tsx?$/.test(file)

/** Binary assets: a match inside compressed bytes would be noise. SVG stays in, it is text. */
const BINARY = /\.(png|jpe?g|gif|webp|avif|ico|woff2?|ttf|otf|eot|pdf|mp4|webm|mov|mp3|zip|gz)$/i

function walk(dir: string): string[] {
  return readdirSync(path.join(ROOT, dir), { withFileTypes: true }).flatMap((entry) => {
    const rel = `${dir}/${entry.name}`
    if (entry.isDirectory()) return walk(rel)
    return BINARY.test(entry.name) ? [] : [rel]
  })
}

const FILES = [...walk('src'), ...walk('public')].filter((file) => !isTest(file))

function violations(): string[] {
  const found: string[] = []
  for (const file of FILES) {
    const raw = readFileSync(path.join(ROOT, file), 'utf8')
    for (const { name, pattern } of FORBIDDEN) {
      const text = EXEMPT.filter((e) => e.file === file && e.name === name).reduce((t, e) => e.strip(t), raw)
      if (pattern.test(text)) found.push(`${file}: ${name}`)
    }
  }
  return found
}

describe('content guard (RB-28)', () => {
  it('finds no forbidden string in src/ or public/ outside the exemptions', () => {
    expect(violations()).toEqual([])
  })

  it('scans the trees it claims to', () => {
    // A walk that silently found nothing would pass the test above.
    expect(FILES).toContain('src/app/lib/site.ts')
    expect(FILES.some((file) => file.startsWith('public/'))).toBe(true)
  })

  it('has no stale exemption', () => {
    // An exemption whose file or match has gone is a hole waiting for the
    // next string to land in it unnoticed.
    const stale = EXEMPT.filter(({ file, name }) => {
      const pattern = FORBIDDEN.find((f) => f.name === name)?.pattern
      if (!pattern || !FILES.includes(file)) return true
      return !pattern.test(readFileSync(path.join(ROOT, file), 'utf8'))
    }).map(({ file, name, why }) => `${file}: ${name} (${why})`)
    // The hand-off copy only names the docs host in some pages' files.
    const meaningful = stale.filter((entry) => !entry.startsWith('src/i18n/rebuild/source/'))
    expect(meaningful).toEqual([])
  })

  it('keeps the server-side RPC fallbacks out of client code', () => {
    // Only the route reads the contracts; anything else may take the type alone.
    const importers = FILES.filter((file) => /\.tsx?$/.test(file)).filter((file) =>
      /^import (?!type ).*from '@\/app\/lib\/network-stats\/read-network-stats'/m.test(
        readFileSync(path.join(ROOT, file), 'utf8')
      )
    )
    expect(importers).toEqual(['src/app/api/network-stats/route.ts'])
  })
})
