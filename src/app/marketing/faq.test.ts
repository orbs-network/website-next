import { renderToStaticMarkup } from 'react-dom/server'
import { createTranslator, type AbstractIntlMessages } from 'next-intl'
import { describe, expect, it, vi } from 'vitest'
import en from '@/i18n/messages/en.json'
import ja from '@/i18n/messages/ja.json'
import ko from '@/i18n/messages/ko.json'
import type { Locale } from '@/i18n/locales'
import { FaqPage } from './faq'

const catalogs = { en, ja, ko }
vi.mock('next-intl/server', () => ({
  getTranslations: async ({ locale, namespace }: { locale: Locale; namespace: string }) =>
    createTranslator({
      locale,
      messages: catalogs[locale] as AbstractIntlMessages,
      namespace,
      onError: (error) => {
        throw error
      },
    }),
}))

describe('FAQ', () => {
  it('renders fourteen complete English answers with product-specific custody and useful destinations', async () => {
    const html = renderToStaticMarkup(await FaqPage({ path: '/faq', locale: 'en', namespace: 'pages.faq' }))
    expect(html.match(/<details\b/g)).toHaveLength(14)
    expect(html).toContain('Execution depends on market conditions and available liquidity.')
    expect(html).toContain('funds remain there until execution')
    expect(html).toContain('collateral handled by the relevant contracts')
    for (const href of ['/security-and-audits/', '/ecosystem/', '/agentic/', '/contact/', 'https://docs.orbs.com/']) {
      expect(html).toContain(`href="${href}"`)
    }
    expect(html).not.toContain('TON Minter')
    expect(html).not.toContain('fixed 10% APR')
  })

  it('retains the Korean FAQ and marks Japanese English fallback text correctly', async () => {
    const korean = renderToStaticMarkup(await FaqPage({ path: '/faq', locale: 'ko', namespace: 'pages.faq' }))
    expect(korean.match(/<details\b/g)).toHaveLength(14)
    expect(korean).not.toContain('Where do I start?')
    const japanese = renderToStaticMarkup(await FaqPage({ path: '/faq', locale: 'ja', namespace: 'pages.faq' }))
    expect(japanese.match(/<details\b/g)).toHaveLength(14)
    expect(japanese).toMatch(/<summary lang="en"[^>]*>What is Orbs\?/)
  })
})
