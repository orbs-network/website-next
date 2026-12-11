import { existsSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { llmsTxt } from './llms-txt'
import { CANONICAL_ORIGIN, DOCS_ORIGIN, PORTAL_URL } from './site'

const here = path.dirname(fileURLToPath(import.meta.url))
const EN_ROUTES = path.resolve(here, '../(en)')

/** SPEC Appendix C: the docs paths that must answer 200 on the final docs host. */
const APPENDIX_C = new Set([
  '/',
  '/ai',
  '/ai/mcp',
  '/ai/skill',
  '/dperps/api',
  '/dperps/api.md',
  '/dspot/guides/ai-agent',
  '/dspot/guides/sltp-wallet',
  '/dspot/guides/twap-recurring',
  '/dspot/limit-orders',
  '/dspot/stop-loss-take-profit',
  '/dspot/swap-aggregator',
  '/dspot/twap',
  '/llms.txt',
  '/network',
  '/network/execution-services',
  '/network/staking',
  '/quickstart/limit-order',
])

const links = [...llmsTxt().matchAll(/\]\(([^)]+)\)/g)].map(([, href]) => href)

describe('/llms.txt', () => {
  it('names no preview host except through DOCS_ORIGIN', () => {
    expect(llmsTxt().replaceAll(DOCS_ORIGIN, '')).not.toMatch(/netlify\.app|vercel\.app/)
    for (const file of ['llms-txt.ts', '../llms.txt/route.ts']) {
      expect(readFileSync(path.resolve(here, file), 'utf8')).not.toMatch(/netlify\.app|vercel\.app/)
    }
  })

  it('links the docs only on paths from Appendix C', () => {
    const docs = links.filter((href) => href.startsWith(DOCS_ORIGIN))
    expect(docs.map((href) => href.slice(DOCS_ORIGIN.length))).toEqual(['/dperps/api', '/'])
    for (const href of docs) expect(APPENDIX_C).toContain(href.slice(DOCS_ORIGIN.length))
  })

  it('links the partner portal through PORTAL_URL', () => {
    expect(links).toContain(PORTAL_URL)
  })

  it('links site pages that exist, canonically and with the trailing slash', () => {
    const site = links.filter((href) => href.startsWith(CANONICAL_ORIGIN))
    expect(site).toHaveLength(10)
    for (const href of site) {
      const route = href.slice(CANONICAL_ORIGIN.length)
      expect(route).toMatch(/^\/.*\/$/)
      expect(existsSync(path.join(EN_ROUTES, route, 'page.tsx')), route).toBe(true)
    }
  })

  it('carries no unfinished copy', () => {
    expect(llmsTxt()).not.toMatch(/\[CONFIRM|—/)
  })
})
