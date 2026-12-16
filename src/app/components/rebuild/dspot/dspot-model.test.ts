import { createHash } from 'node:crypto'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { createTranslator, type AbstractIntlMessages } from 'next-intl'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'
import en from '@/i18n/messages/rebuild/en.json'
import ja from '@/i18n/messages/rebuild/ja.json'
import ko from '@/i18n/messages/rebuild/ko.json'
import { localeAlternates, placeholderRobots, translatedLocalesFor } from '@/i18n/availability'
import keys from '@/i18n/rebuild/keys.json'
import { findLocalePageMeta } from '@/app/marketing/page-meta'
import { dspotMetadata } from './dspot-metadata'
import { DSPOT_DOCS, DSPOT_ROUTES, FULL_ROWS, KEY_ROWS, MARQUEE, SOLVERS } from './dspot-model'
import { wavePaths } from './hero-waves'
import { RebuildDspot } from './rebuild-dspot'
import { signWindowClass, walkIndex } from './sign-walk'
import { FLOAT_INSET, floatsAt, jumpTarget } from '../use-step-walk'
import { SPHERE_EDGE_COUNT, SPHERE_POINT_COUNT, SPHERE_START_ANGLE, sphereFrame } from '../sphere-geometry'
import { rebuildTabTitle } from '@/app/lib/rebuild-share'

const CATALOGS = { en, ja, ko } as const
type CatalogLocale = keyof typeof CATALOGS

vi.mock('next-intl/server', () => ({
  getTranslations: async ({ locale, namespace }: { locale: CatalogLocale; namespace: string }) =>
    createTranslator({
      locale,
      messages: { rb: CATALOGS[locale] } as unknown as AbstractIntlMessages,
      namespace,
      onError: (error) => {
        throw error
      },
    }),
}))

const dir = join(process.cwd(), 'src/app/components/rebuild/dspot')

const lookup = (messages: unknown, path: string) =>
  path
    .split('.')
    .reduce<unknown>((o, k) => (o && typeof o === 'object' ? (o as Record<string, unknown>)[k] : undefined), messages)

/** A catalog string as it reads on the page: tags dropped, ICU quotes unescaped. */
const plain = (value: string) => value.replace(/<\/?[a-z0-9]+>/g, '').replace(/''/g, "'")

/** The rendered page's text, entities decoded, tags dropped. */
const pageText = (html: string) =>
  html
    .replace(/<[^>]+>/g, '')
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')

const sha = (value: string) => createHash('sha256').update(value).digest('hex')

const render = async (locale: CatalogLocale) => renderToStaticMarkup(await RebuildDspot({ locale }))

describe('rebuilt dSPOT page', () => {
  it.each(Object.keys(CATALOGS) as CatalogLocale[])(
    'renders every string of the reference page in %s',
    async (locale) => {
      const html = await render(locale)
      const text = pageText(html)
      // Accessible names live in attributes, not text.
      const attrs = pageText([...html.matchAll(/aria-label="([^"]*)"/g)].map(([, v]) => v).join('\n'))
      const missing = Object.values(keys.dspot)
        .filter((k) => !k.startsWith('meta.'))
        .filter((k) => {
          const value = lookup(CATALOGS[locale].dspot, k)
          if (typeof value !== 'string') return true
          const p = plain(value)
          return !text.includes(p) && !attrs.includes(p)
        })
      expect(missing).toEqual([])
    }
  )

  it('names the competitors Competitor A, B and C only', async () => {
    const text = pageText(await render('en'))
    expect(text).toContain('Competitor A')
    expect(text).toContain('Competitor B')
    expect(text).toContain('Competitor C')
    expect(text).not.toMatch(/Competitor [D-Z]/)
    for (const row of [...KEY_ROWS, ...FULL_ROWS]) expect(row.cells).toHaveLength(4)
  })

  it.each(Object.keys(CATALOGS) as CatalogLocale[])('has no em dashes in its %s copy', async (locale) => {
    expect(pageText(await render(locale))).not.toContain('—')
  })

  it('is reachable in all three languages through the registry, with its own metadata', () => {
    expect(translatedLocalesFor('/dspot')).toEqual(['en', 'ja', 'ko'])
    for (const locale of ['en', 'ja', 'ko'] as const) {
      const entry = findLocalePageMeta('/dspot', locale)
      expect(entry?.namespace).toBe('rb.dspot')
      expect(entry?.metadata).toBe(dspotMetadata)
      expect(placeholderRobots('/dspot', locale)).toBeUndefined()
    }
    expect(localeAlternates('/dspot', 'en').languages).toEqual({
      en: 'https://www.orbs.com/dspot/',
      ja: 'https://www.orbs.com/jp/dspot/',
      ko: 'https://www.orbs.com/ko/dspot/',
      'x-default': 'https://www.orbs.com/dspot/',
    })
  })

  it.each(['en', 'ja', 'ko'] as const)(
    'takes its %s title and description from the catalog, without a second brand',
    async (locale) => {
      const meta = await dspotMetadata(locale)
      const title = String(lookup(CATALOGS[locale].dspot, 'meta.title')).replace(/<\/?wbr>/g, '')
      expect(meta.title).toEqual({ absolute: rebuildTabTitle('/dspot', locale) })
      expect(meta.openGraph?.title).toBe(title)
      expect(meta.twitter?.title).toBe(title)
      expect(String(meta.description)).not.toMatch(/<wbr>/)
      expect(meta.alternates?.canonical).toBe(
        `https://www.orbs.com/${locale === 'en' ? '' : locale === 'ja' ? 'jp/' : 'ko/'}dspot/`
      )
    }
  )

  it('links only to pages that exist, and to the docs through `docsUrl`', async () => {
    const app = join(process.cwd(), 'src/app/(en)')
    const missing = Object.values(DSPOT_ROUTES)
      .filter((r) => r !== '/')
      .filter((r) => !existsSync(join(app, r.replace(/^\/|\/$/g, ''))))
    expect(missing).toEqual([])
    expect(Object.values(DSPOT_DOCS).every((p) => p.startsWith('/'))).toBe(true)
    const html = await render('ko')
    for (const r of ['/ko/', '/ko/dperps/', '/ko/security-and-audits/', '/ko/contact/'])
      expect(html).toContain(`href="${r}"`)
  })

  it('serves every logo it names, and names only the reference solvers', () => {
    expect(SOLVERS.map((s) => s.name)).toEqual(['Velora', 'OpenOcean', 'KyberSwap', 'Lumia', 'Fly'])
    expect(SOLVERS.filter((s) => !existsSync(join(process.cwd(), 'public', s.src)))).toEqual([])
    // Two labelled passes, then two decorative ones for the loop.
    expect(MARQUEE).toHaveLength(20)
    expect(MARQUEE.filter((m) => m.labelled)).toHaveLength(10)
  })

  it('links no preview hosts directly', () => {
    const files = readdirSync(dir).filter((f) => /\.(ts|tsx|css)$/.test(f) && !f.endsWith('.test.ts'))
    const offenders = files.filter((f) => /netlify\.app|vercel\.app/.test(readFileSync(join(dir, f), 'utf8')))
    expect(offenders).toEqual([])
  })

  it("draws the hero's waves exactly as the reference does", () => {
    const paths = wavePaths()
    expect(paths).toHaveLength(27)
    expect(paths[0].startsWith('M70,154.2L78,153.1L86,151.3L94,149.0L102,146.4')).toBe(true)
    expect(paths[26].endsWith('L366,383.3L374,382.7L382,381.3L390,379.3')).toBe(true)
    // sha256 of the reference's 27 `d` attributes joined by "|".
    expect(sha(paths.join('|'))).toBe('bea2eaa31f53d29f200fd340e7eee870a1c655eb8230713e142cbc3a221131fe')
  })

  it("draws the sphere's first frame exactly as the reference does", () => {
    expect([SPHERE_EDGE_COUNT, SPHERE_POINT_COUNT]).toEqual([120, 42])
    const { lines, points } = sphereFrame(SPHERE_START_ANGLE)
    const markup =
      lines
        .map(
          (l) =>
            `<line class="e" x1="${l.x1}" y1="${l.y1}" x2="${l.x2}" y2="${l.y2}" stroke-opacity="${l.strokeOpacity}"></line>`
        )
        .join('') +
      points
        .map((p) => `<circle class="v" cx="${p.cx}" cy="${p.cy}" r="${p.r}" opacity="${p.opacity}"></circle>`)
        .join('')
    expect(
      markup.startsWith('<line class="e" x1="152.8" y1="89.0" x2="142.2" y2="174.3" stroke-opacity="0.85"></line>')
    ).toBe(true)
    expect(markup.endsWith('<circle class="v" cx="376.9" cy="172.7" r="1.3" opacity=".25"></circle>')).toBe(true)
    // sha256 of the reference's `g[data-g]` contents after its first draw.
    expect(sha(markup)).toBe('4e135383a076cdb89cc6bc29201f78d74f735935e34b4afd75afe9dee8897f4d')
  })

  it('walks the signing steps as the reference does', () => {
    // Side by side (one row): progress through the middle 70% of the screen.
    expect(walkIndex([500, 500, 500], { top: 900, height: 300 }, 1000)).toBe(0)
    expect(walkIndex([500, 500, 500], { top: 500, height: 300 }, 1000)).toBe(1)
    expect(walkIndex([500, 500, 500], { top: 100, height: 300 }, 1000)).toBe(2)
    // Stacked and tall: the last step whose top is above the middle.
    expect(walkIndex([100, 450, 800], { top: 100, height: 900 }, 1000)).toBe(1)
    expect(walkIndex([600, 950, 1300], { top: 600, height: 900 }, 1000)).toBe(0)
    expect(signWindowClass(-1)).toBe('rvb-signwin s2 s3')
    expect(signWindowClass(0)).toBe('rvb-signwin play')
    expect(signWindowClass(1)).toBe('rvb-signwin play s2')
    expect(signWindowClass(2)).toBe('rvb-signwin play s2 s3')
  })

  it('floats the step bar only while it would cover nothing past its section', () => {
    const vh = 844
    const away = { top: 1200, bottom: 1262 }
    // Narrow, section filling the screen, bar's place off screen: it floats.
    expect(floatsAt({ top: -200, bottom: 1500 }, away, vh, 390)).toBe(true)
    // Its place on screen: it sits there instead (after a jump, under the panel).
    expect(floatsAt({ top: -200, bottom: 1500 }, { top: 588, bottom: 650 }, vh, 390)).toBe(false)
    // The section's foot has risen above the bar: floating would cover what follows.
    expect(floatsAt({ top: -900, bottom: vh - FLOAT_INSET }, away, vh, 390)).toBe(false)
    expect(floatsAt({ top: -900, bottom: vh - FLOAT_INSET + 1 }, away, vh, 390)).toBe(true)
    // Section not yet far enough up, or a wide screen: never.
    expect(floatsAt({ top: vh * 0.65, bottom: 2000 }, away, vh, 390)).toBe(false)
    expect(floatsAt({ top: -200, bottom: 1500 }, away, 900, 1440)).toBe(false)
  })

  it('jumps so that a step bar which stays in place stays on screen', () => {
    // No bar to keep: the picture's top just under the 76px header.
    expect(jumpTarget(3000, null, 844)).toBe(3000 - 76)
    // dSPOT at 390: the order (466px) and its bar (28px under it, 62px tall) fit under the header.
    expect(jumpTarget(3000, 3000 + 466 + 28 + 62, 844)).toBe(3000 - 76)
    // A short screen: the bar's foot sits FLOAT_INSET above the screen's foot instead.
    expect(jumpTarget(3000, 3000 + 512 + 28 + 62, 568)).toBe(3000 + 512 + 28 + 62 + FLOAT_INSET - 568)
    // Never above the top of the page.
    expect(jumpTarget(20, null, 844)).toBe(0)
  })
})
