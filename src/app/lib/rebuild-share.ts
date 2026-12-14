import type { Locale } from '@/i18n/locales'
import type { SocialImage } from './social-metadata'

/**
 * The rebuilt pages' short tab titles and share images (SPEC RB-24).
 *
 * The tab carries the short form ("dPERPS | Orbs"); `og:title` and
 * `twitter:title` keep the catalog's long `meta.title`. The short forms are the
 * reference's `<title>` text: they were added to the mockup after the string
 * freeze, so the catalog does not carry them, and the catalog is regenerated
 * from the hand-off and must not be edited by hand. The reference wrote them
 * "dPERPS / Orbs"; the review of 14 December 2026 asked for one separator
 * across the site, so they use the root template's "|" like every other page.
 *
 * Each page has one 1200x630 share image per locale, from the hand-off's
 * `assets/og/`, served from `public/social/<locale>/<image>.png`. Its alt text
 * is the long title, as in the reference (`socialMetadata` defaults to it).
 */
type RebuildShare = { image: string; tab: Record<Locale, string> }

export const REBUILD_SHARE: Record<string, RebuildShare> = {
  '/': {
    image: 'home',
    tab: { en: 'Home | Orbs', ko: '홈 | Orbs', ja: 'ホーム | Orbs' },
  },
  '/dperps': {
    image: 'dperps',
    tab: { en: 'dPERPS | Orbs', ko: 'dPERPS | Orbs', ja: 'dPERPS | Orbs' },
  },
  '/dspot': {
    image: 'dspot',
    tab: { en: 'dSPOT | Orbs', ko: 'dSPOT | Orbs', ja: 'dSPOT | Orbs' },
  },
  '/execution-services': {
    image: 'execution-services',
    tab: { en: 'Execution Services | Orbs', ko: 'Execution Services | Orbs', ja: 'Execution Services | Orbs' },
  },
  '/agentic': {
    image: 'agentic',
    tab: { en: 'Agentic | Orbs', ko: 'Agentic | Orbs', ja: 'Agentic | Orbs' },
  },
  '/institutional': {
    image: 'institutional',
    tab: { en: 'Institutional | Orbs', ko: '기관 | Orbs', ja: '機関投資家向け | Orbs' },
  },
  '/overview': {
    image: 'overview',
    tab: { en: 'Network | Orbs', ko: '네트워크 | Orbs', ja: 'ネットワーク | Orbs' },
  },
  '/pos': {
    image: 'pos',
    tab: { en: 'Staking | Orbs', ko: '스테이킹 | Orbs', ja: 'ステーキング | Orbs' },
  },
  '/governance': {
    image: 'governance',
    tab: { en: 'Governance | Orbs', ko: '거버넌스 | Orbs', ja: 'ガバナンス | Orbs' },
  },
  '/security-and-audits': {
    image: 'security-and-audits',
    tab: { en: 'Security | Orbs', ko: '보안 | Orbs', ja: 'セキュリティ | Orbs' },
  },
  '/ecosystem': {
    image: 'ecosystem',
    tab: { en: 'Ecosystem | Orbs', ko: '생태계 | Orbs', ja: 'エコシステム | Orbs' },
  },
  '/faq': {
    image: 'faq',
    tab: { en: 'FAQ | Orbs', ko: 'FAQ | Orbs', ja: 'よくある質問 | Orbs' },
  },
  '/news': {
    image: 'news',
    tab: { en: 'News | Orbs', ko: '뉴스 | Orbs', ja: 'ニュース | Orbs' },
  },
  '/brand-assets': {
    image: 'brand-assets',
    tab: { en: 'Brand assets | Orbs', ko: '브랜드 자료 | Orbs', ja: 'ブランドアセット | Orbs' },
  },
  '/oip10-burn': {
    image: 'oip10-burn',
    tab: { en: 'Burn tracker | Orbs', ko: '소각 트래커 | Orbs', ja: 'バーントラッカー | Orbs' },
  },
}

function entry(path: string): RebuildShare {
  const share = REBUILD_SHARE[path]
  if (!share) throw new Error(`No rebuild share entry for ${path}`)
  return share
}

/** The short tab title, e.g. "dPERPS | Orbs"; set as an absolute title so the root template adds nothing. */
export function rebuildTabTitle(path: string, locale: Locale): string {
  return entry(path).tab[locale]
}

/** The page's share image in this locale. */
export function rebuildShareImage(path: string, locale: Locale): SocialImage {
  return { url: `/social/${locale}/${entry(path).image}.png`, width: 1200, height: 630 }
}
