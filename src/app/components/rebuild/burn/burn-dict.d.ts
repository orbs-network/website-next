/** Types for `burn-dict.js`, plain JavaScript like the app it came from. */
export type BurnLang = 'en' | 'ko' | 'ja'
export const BURN_DICT: Readonly<Record<BurnLang, Readonly<Record<string, string>>>>
