import type { Locale } from '@/i18n/locales'

/** Korean community destinations; other locales retain their existing links. */
export const KOREAN_SOCIAL_LINKS = {
  x: 'https://x.com/orbs_korea',
  telegram: 'https://t.me/orbskrannouncement',
  youtube: 'https://bit.ly/3hFQfnC',
} as const

/** Japanese community destinations, on every `/jp/` page (SPEC RB-04). */
export const JAPANESE_SOCIAL_LINKS = {
  x: 'https://x.com/JapanOrbs',
  telegram: 'https://t.me/orbsjpannouncements',
} as const

const LOCALE_SOCIAL_LINKS: Partial<Record<Locale, Record<string, string>>> = {
  ko: KOREAN_SOCIAL_LINKS,
  ja: JAPANESE_SOCIAL_LINKS,
}

export function socialHrefForLocale(platform: string, fallback: string, locale: Locale): string {
  return LOCALE_SOCIAL_LINKS[locale]?.[platform] ?? fallback
}
