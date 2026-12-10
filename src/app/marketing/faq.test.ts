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

describe('dTWAP and dLIMIT FAQ', () => {
  // `/faq` is the rebuilt page (`components/rebuild/faq`); this renderer now
  // serves only the markdown FAQ.
  it.each(['en', 'ko'] as const)('renders every %s question as a disclosure', async (locale) => {
    const html = renderToStaticMarkup(
      await FaqPage({ path: '/dtwap-and-dlimit-faq', locale, namespace: 'pages.dtwapDlimitFaq' })
    )
    expect(html.match(/<details\b/g)).toHaveLength(12)
    expect(html).toContain(locale === 'en' ? 'When should I use a dTWAP order?' : 'dTWAP 주문은 언제 사용하면 좋나요?')
  })
})
