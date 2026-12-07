#!/usr/bin/env node
/**
 * Regenerates the rebuild's next-intl messages from the Orbs string catalogs.
 *
 *   node scripts/rebuild-strings.mjs           write the generated files
 *   node scripts/rebuild-strings.mjs --check   fail if they are out of date
 *
 * Inputs:  src/i18n/rebuild/source/*.json   (the hand-off catalogs, verbatim)
 *          src/i18n/rebuild/keys.json       (hash -> semantic key, per page)
 *          src/i18n/rebuild/linebreaks.json (Japanese line-break corrections)
 * Outputs: src/i18n/messages/rebuild/{en,ko,ja}.json
 *          src/i18n/rebuild/tags.json      (attributes for numbered rich-text tags)
 *
 * A copy edit from Orbs arrives as a diff by string key: apply it to the source
 * catalog, run this, commit both. The encoding rules live in compile.ts.
 */
import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { compile, nest, LOCALES } from '../src/i18n/rebuild/compile.ts'
import { breakJapanese } from '../src/i18n/rebuild/linebreak.ts'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const sourceDir = join(root, 'src/i18n/rebuild/source')
const check = process.argv.includes('--check')

const sources = {}
for (const file of readdirSync(sourceDir).sort()) {
  if (!file.endsWith('.json') || file.startsWith('_locale-overrides')) continue
  sources[file] = JSON.parse(readFileSync(join(sourceDir, file), 'utf8'))
}
const keys = JSON.parse(readFileSync(join(root, 'src/i18n/rebuild/keys.json'), 'utf8'))
const rules = JSON.parse(readFileSync(join(root, 'src/i18n/rebuild/linebreaks.json'), 'utf8'))
const { messages, tags } = compile(sources, keys, {
  ja: (m, ns, hash, segment) => breakJapanese(m, ns, hash, segment.where, rules),
})

const outputs = { [join(root, 'src/i18n/rebuild/tags.json')]: tags }
for (const locale of LOCALES) {
  const nested = Object.fromEntries(Object.entries(messages[locale]).map(([ns, flat]) => [ns, nest(flat)]))
  outputs[join(root, `src/i18n/messages/rebuild/${locale}.json`)] = nested
}

let stale = 0
for (const [path, data] of Object.entries(outputs)) {
  const text = JSON.stringify(data, null, 2) + '\n'
  if (check) {
    let current = ''
    try {
      current = readFileSync(path, 'utf8')
    } catch {}
    if (current !== text) {
      console.error(`out of date: ${path.slice(root.length + 1)}`)
      stale++
    }
  } else writeFileSync(path, text)
}
if (stale) {
  console.error('Run `npm run rebuild-strings` and commit the result.')
  process.exit(1)
}
console.log(check ? 'rebuild strings up to date' : 'rebuild strings written')
