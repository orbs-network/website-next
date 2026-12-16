import { renderToStaticMarkup } from 'react-dom/server'
import { createTranslator, type AbstractIntlMessages } from 'next-intl'
import { describe, expect, it, vi } from 'vitest'
import en from '@/i18n/messages/en.json'
import ko from '@/i18n/messages/ko.json'
import rbEn from '@/i18n/messages/rebuild/en.json'
import rbKo from '@/i18n/messages/rebuild/ko.json'
import { INTEGRATION_COUNTS } from '@/content/shared/integrations'
import { VENUES_LOGOS } from '@/content/pages/venues'
import { RebuildVenues } from './rebuild-venues'

/** The catalogs as `src/i18n/request.ts` assembles them. */
const catalogs = { en: { ...en, rb: rbEn }, ko: { ...ko, rb: rbKo } }
vi.mock('next-intl/server', () => ({
  getTranslations: async ({ locale, namespace }: { locale: 'en' | 'ko'; namespace: string }) =>
    createTranslator({
      locale,
      messages: catalogs[locale] as unknown as AbstractIntlMessages,
      namespace,
      onError: (error) => {
        throw error
      },
    }),
}))

const render = async (locale: 'en' | 'ko') => renderToStaticMarkup(await RebuildVenues({ locale }))

describe('venues page', () => {
  it('keeps the venue copy, CTAs and the SushiSwap four-chain rollout', async () => {
    const html = await render('en')
    expect(html).toContain('Your venue. More ways to trade.')
    expect(html).toContain('$14B+')
    expect(html).toContain('Processed')
    expect(html).toContain('href="/contact/"')
    expect(html).toContain('href="https://docs.orbs.com/"')
    expect(html).toContain('Ethereum, Base, Arbitrum and Katana')
    expect(html).toContain('Bring dSPOT to your venue')
    expect(html).not.toContain('Explore the UI kit')
  })

  it('takes the venue and chain counts from the integration inventory', async () => {
    const html = await render('en')
    expect(html).toContain(`<span class="fig">${INTEGRATION_COUNTS.venueCount}</span>`)
    expect(html).toContain(`<span class="fig">${INTEGRATION_COUNTS.chainCount}</span>`)
  })

  it('folds the three closing statements into the closing headline, with no marquee', async () => {
    const html = await render('en')
    expect(html.replace(/<[^>]+>/g, '')).toContain('Advanced orders. More liquidity routes. Your brand.')
    expect(html.match(/class="vn-phrase"/g)).toHaveLength(3)
    expect(html).not.toContain('marquee')
  })

  it('names every partner wordmark, with a file per theme', async () => {
    const html = await render('en')
    for (const logo of VENUES_LOGOS) {
      expect(html).toContain(`aria-label="${logo.name}"`)
      expect(html).toContain(`src="${logo.light}"`)
      expect(html).toContain(`src="${logo.dark}"`)
    }
    expect(VENUES_LOGOS.map((logo) => logo.name)).toEqual([
      'PancakeSwap',
      'SushiSwap',
      'THENA',
      'QuickSwap',
      'SpookySwap',
      'SwapX',
    ])
  })

  it('renders Korean with Korean links and a Korean list of chains', async () => {
    const html = await render('ko')
    expect(html).toContain('자체 플랫폼에 더 다양한 거래 방식을.')
    expect(html).toContain('href="/ko/contact/"')
    expect(html).toContain('href="/ko/"')
    expect(html).not.toContain('Arbitrum and Katana')
    expect(html).toContain('Katana에 도입되었습니다')
  })
})
