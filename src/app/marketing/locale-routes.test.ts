import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { MARKETING_PAGE_PATHS, REBUILT_PAGE_PATHS } from '@/content/pages'
import { localesFor } from '@/i18n/availability'
import { LOCALES, type Locale } from '@/i18n/locales'
import { CATCH_ALL_PAGE_PATHS } from './registry'

const APP = join(process.cwd(), 'src/app')
const ROUTE_DIR: Record<Locale, string> = { en: '(en)', ko: '(ko)/ko', ja: '(jp)/jp' }
const routeFile = (path: string, locale: Locale) => join(APP, ROUTE_DIR[locale], path, 'page.tsx')

/** The module specifiers a source file imports. */
function importsOf(file: string): string[] {
  return [...readFileSync(join(APP, file), 'utf8').matchAll(/^import [^'"]*['"]([^'"]+)['"]/gm)].map((m) => m[1])
}

describe('rebuilt pages have a route of their own in each locale (SPEC RB-27)', () => {
  it.each(REBUILT_PAGE_PATHS)('%s', (path) => {
    for (const locale of LOCALES) {
      const file = routeFile(path, locale)
      if (!localesFor(path).includes(locale)) {
        // No availability check in the route: the file existing is what makes the page exist.
        expect(existsSync(file), `${file} serves a page not available in ${locale}`).toBe(false)
        continue
      }
      expect(existsSync(file), `${file} is missing`).toBe(true)
      const source = readFileSync(file, 'utf8')
      expect(source).toContain(`const PATH = '${path}'`)
      expect(source).toContain(`marketingMetadata(PATH, '${locale}')`)
      expect(source).toContain(`locale="${locale}"`)
    }
  })

  it('splits the marketing paths between the catch-alls and the rebuilt routes', () => {
    expect(new Set(CATCH_ALL_PAGE_PATHS).size + REBUILT_PAGE_PATHS.length).toBe(MARKETING_PAGE_PATHS.length)
    expect(new Set([...CATCH_ALL_PAGE_PATHS, ...REBUILT_PAGE_PATHS])).toEqual(new Set(MARKETING_PAGE_PATHS))
  })

  // A rebuilt page in either graph brings its stylesheet to every route that imports it.
  it.each(['marketing/registry.tsx', 'marketing/page-meta.ts', 'marketing/metadata.ts'])(
    '%s imports no rebuilt page',
    (file) => {
      const rebuilt = importsOf(file).filter((m) => m.startsWith('@/app/components/rebuild/'))
      expect(rebuilt.filter((m) => !m.endsWith('-metadata'))).toEqual([])
    }
  )
})
