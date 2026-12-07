import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { FOOTER_SOCIALS } from '@/app/components/rebuild/footer/footer-model'
import { ClosingSocialButtons } from '@/components/marketing/closing-cta'
import { CONTACT_CHANNELS, contactChannelsForLocale } from '@/content/pages/contact'
import type { Locale } from '@/i18n/locales'
import { JAPANESE_SOCIAL_LINKS, KOREAN_SOCIAL_LINKS, socialHrefForLocale } from './socials'

const footerHrefs = (locale: Locale) =>
  Object.fromEntries(FOOTER_SOCIALS.map(({ key, href }) => [key, socialHrefForLocale(key, href, locale)]))

describe('footer community destinations', () => {
  const english = Object.fromEntries(FOOTER_SOCIALS.map(({ key, href }) => [key, href]))

  it('keeps the global accounts in English', () => {
    expect(footerHrefs('en')).toEqual(english)
  })

  it('overrides X, Telegram and YouTube in Korean', () => {
    expect(footerHrefs('ko')).toEqual({ ...english, ...KOREAN_SOCIAL_LINKS })
  })

  it('overrides X and Telegram in Japanese (SPEC RB-04)', () => {
    expect(footerHrefs('ja')).toEqual({
      ...english,
      x: 'https://x.com/JapanOrbs',
      telegram: 'https://t.me/orbsjpannouncements',
    })
  })
})

describe('Korean edition community destinations', () => {
  it('updates the shared closing CTAs per locale', () => {
    const props = {
      follow: 'Follow',
      community: 'Join',
      x: 'https://twitter.com/orbs_network',
      telegram: 'https://t.me/OrbsNetwork',
    }
    const korean = renderToStaticMarkup(createElement(ClosingSocialButtons, { ...props, locale: 'ko' }))
    expect(korean).toContain(`href="${KOREAN_SOCIAL_LINKS.x}"`)
    expect(korean).toContain(`href="${KOREAN_SOCIAL_LINKS.telegram}"`)
    const english = renderToStaticMarkup(createElement(ClosingSocialButtons, { ...props, locale: 'en' }))
    expect(english).toContain(`href="${props.x}"`)
    expect(english).toContain(`href="${props.telegram}"`)
    const japanese = renderToStaticMarkup(createElement(ClosingSocialButtons, { ...props, locale: 'ja' }))
    expect(japanese).toContain(`href="${JAPANESE_SOCIAL_LINKS.x}"`)
    expect(japanese).toContain(`href="${JAPANESE_SOCIAL_LINKS.telegram}"`)
  })

  it('updates only Korean-audience contact rows on the Korean page', () => {
    expect(contactChannelsForLocale('en')).toBe(CONTACT_CHANNELS)
    expect(contactChannelsForLocale('ja')).toBe(CONTACT_CHANNELS)
    for (const group of contactChannelsForLocale('ko')) {
      const original = CONTACT_CHANNELS.find(({ key }) => key === group.key)!
      expect(group.links.filter(({ language }) => language !== 'ko')).toEqual(
        original.links.filter(({ language }) => language !== 'ko')
      )
      const korean = group.links.find(({ language }) => language === 'ko')
      const key = group.key === 'community' ? 'telegram' : group.key
      if (key in KOREAN_SOCIAL_LINKS)
        expect(korean?.url).toBe(KOREAN_SOCIAL_LINKS[key as keyof typeof KOREAN_SOCIAL_LINKS])
    }
  })
})
