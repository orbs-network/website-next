import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import en from '@/i18n/messages/rebuild/en.json'
import ja from '@/i18n/messages/rebuild/ja.json'
import ko from '@/i18n/messages/rebuild/ko.json'
import { FOOTER_COLUMNS, FOOTER_LEGAL, FOOTER_SOCIALS } from './footer-model'

const allLinks = [...FOOTER_COLUMNS.flatMap((c) => c.links), ...FOOTER_LEGAL]
const label = (l: (typeof allLinks)[number]) => ('name' in l.label ? l.label.name : l.label.key)

describe('footer', () => {
  it('lists the reference columns and links in order (SPEC RB-04)', () => {
    expect(FOOTER_COLUMNS.map((c) => [c.key, c.links.map(label)])).toEqual([
      ['products', ['dPERPS', 'dSPOT', 'Execution Services']],
      ['tools', ['footer.startBuilding', 'nav.playground', 'Orbs Agentic', 'footer.audits']],
      ['solutions', ['footer.forExchanges', 'footer.forInstitutions', 'footer.forAiAgents']],
      [
        'network',
        [
          'nav.overview',
          'footer.proofOfStake',
          'nav.governance',
          'footer.burnTracker',
          'footer.status',
          'GitHub',
          'nav.docs',
        ],
      ],
      ['resources', ['nav.contact', 'nav.faq', 'footer.blog', 'nav.ecosystem', 'nav.media', 'footer.brandAssets']],
    ])
    expect(FOOTER_LEGAL.map(label)).toEqual([
      'footer.termsOfUse',
      'footer.cookies',
      'footer.privacyPolicy',
      'footer.accessibility',
    ])
    expect(FOOTER_SOCIALS.map((s) => s.name)).toEqual(['X', 'GitHub', 'Telegram', 'Discord', 'YouTube', 'Snapshot'])
  })

  it.each([
    ['en', en],
    ['ko', ko],
    ['ja', ja],
  ])('names only catalog keys that exist in %s', (_, messages) => {
    const common = messages.common as unknown as Record<string, Record<string, string>>
    const keys = [
      ...allLinks.flatMap((l) => ('key' in l.label ? [l.label.key] : [])),
      ...FOOTER_COLUMNS.map((c) => c.heading),
      'footer.blurb',
      'footer.networkLive',
    ]
    const missing = keys.filter((k) => {
      const [ns, name] = k.split('.')
      return typeof common[ns]?.[name] !== 'string'
    })
    expect(missing).toEqual([])
  })

  it('links only to pages that exist', () => {
    const app = join(process.cwd(), 'src/app/(en)')
    const missing = allLinks.flatMap((l) => {
      if (!('route' in l.to)) return []
      const dir = l.to.route.replace(/^\/|\/$/g, '')
      // The burn tracker is a static page under public/ until RB-19 ports it.
      return existsSync(join(app, dir)) || existsSync(join(process.cwd(), 'public', dir, 'index.html')) ? [] : [dir]
    })
    expect(missing).toEqual([])
  })

  it('links no preview hosts directly (docs go through `docsUrl`)', () => {
    const hrefs = [
      ...allLinks.flatMap((l) => ('href' in l.to ? [l.to.href] : [])),
      ...FOOTER_SOCIALS.map((s) => s.href),
    ]
    expect(hrefs.filter((h) => /netlify\.app|vercel\.app/.test(h))).toEqual([])
  })
})
