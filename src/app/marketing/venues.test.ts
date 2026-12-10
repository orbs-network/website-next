import { renderToStaticMarkup } from 'react-dom/server'
import { createTranslator, type AbstractIntlMessages } from 'next-intl'
import { describe, expect, it, vi } from 'vitest'
import en from '@/i18n/messages/en.json'
import ja from '@/i18n/messages/ja.json'
import ko from '@/i18n/messages/ko.json'
import type { Locale } from '@/i18n/locales'
import { VenuesPage } from './venues'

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

describe('venues page', () => {
  it('uses the supplied venue CTAs and SushiSwap four-chain rollout', async () => {
    const html = renderToStaticMarkup(await VenuesPage({ locale: 'en' }))
    expect(html).toContain('Your venue. More ways to trade.')
    expect(html).toContain('$14B+')
    expect(html).toContain('Processed')
    expect(html).toContain('href="/contact/"')
    expect(html).toContain('href="https://docs.orbs.com/"')
    expect(html).toContain('Ethereum, Base, Arbitrum and Katana')
    expect(html).toContain('Bring dSPOT to your venue')
    expect(html).not.toContain('Explore the UI kit')
  })
})
