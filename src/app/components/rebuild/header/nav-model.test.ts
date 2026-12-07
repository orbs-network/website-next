import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { localeHref } from '@/i18n/availability'
import messages from '@/i18n/messages/rebuild/en.json'
import { ECOSYSTEM, isCurrentPage, NAV_GROUPS, pageKey } from './nav-model'

const allLinks = [...NAV_GROUPS.flatMap((g) => g.links), ECOSYSTEM]

describe('header menus', () => {
  it('lists the SPEC RB-03 entries in order', () => {
    const labels = NAV_GROUPS.map((g) => [
      g.key,
      g.links.map((l) => ('name' in l.label ? l.label.name : l.label.key.replace('nav.', ''))),
    ])
    expect(labels).toEqual([
      ['products', ['dPERPS', 'dSPOT', 'Execution Services', 'Orbs Agentic', 'institutional']],
      ['builders', ['docs', 'Perps API', 'dspotSdk', 'buildWithAi', 'playground', 'GitHub']],
      ['network', ['overview', 'securityAndAudits', 'networkStatus', 'proofOfStake', 'governance', 'burnTracker']],
      ['resources', ['newsroom', 'media', 'brandAssets', 'faq', 'contact']],
    ])
  })

  it('names only catalog keys that exist', () => {
    const nav = messages.common.nav as Record<string, string>
    const keys = [
      ...allLinks.flatMap((l) => ('key' in l.label ? [l.label.key] : [])),
      ...NAV_GROUPS.map((g) => `nav.${g.key}`),
    ]
    expect(keys.filter((k) => !(k.replace('nav.', '') in nav))).toEqual([])
  })

  it('links only to pages that exist', () => {
    const app = join(process.cwd(), 'src/app/(en)')
    const missing = allLinks.flatMap((l) => {
      if (!('route' in l.to)) return []
      const dir = l.to.route.replace(/^\/|\/$/g, '')
      return existsSync(join(app, dir)) || existsSync(join(process.cwd(), 'public', dir, 'index.html')) ? [] : [dir]
    })
    expect(missing).toEqual([])
  })
})

describe('current page', () => {
  it('compares paths without locale or trailing slash', () => {
    expect(pageKey('/ko/dperps/')).toBe('/dperps')
    expect(pageKey('/jp/')).toBe('/')
    expect(pageKey('/dperps?x=1#faq')).toBe('/dperps')
    expect(isCurrentPage('/ko/dperps/', pageKey(localeHref('/dperps/', 'ko')))).toBe(true)
    expect(isCurrentPage('/dperps/', pageKey('/dspot/'))).toBe(false)
    expect(isCurrentPage('/', undefined)).toBe(false)
  })

  it('does not mark the blog index on a post', () => {
    expect(isCurrentPage('/some-post/', pageKey('/blog/'))).toBe(false)
  })
})
