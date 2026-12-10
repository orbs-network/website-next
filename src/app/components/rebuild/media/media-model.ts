import type { Locale } from '@/i18n/locales'

/**
 * The rebuilt Media page's fixed data (SPEC RB-17). The mentions themselves
 * come from Contentful (`getMediaMentions`) and the page copy from the rebuild
 * catalog (`rb.news`); this holds what is neither.
 */

/** Site pages the page links to, through `localeHref`. */
export const MEDIA_ROUTES = {
  home: '/',
  contact: '/contact/',
  brandAssets: '/brand-assets/',
} as const

/**
 * Publication names for the row's first column, by host.
 *
 * Contentful's `mediaMention` has no publisher field, only a logo asset, and
 * the reference lists each mention by name. The names are the publications'
 * own (the names on those logos); the reference's spellings win where it shows
 * one. A host is looked up as given, then with leading labels dropped, so
 * `markets.businessinsider.com` finds `businessinsider.com` while
 * `news.bitcoin.com` and `finance.yahoo.com` keep names of their own.
 *
 * A host missing here still renders, as its domain (`publisherName`).
 * `media-model.test.ts` fails when the committed snapshot holds one, so a new
 * publication is named when the snapshot is refreshed.
 */
const PUBLISHERS: Readonly<Record<string, string>> = {
  'ambcrypto.com': 'AMBCrypto',
  'analyticsinsight.net': 'Analytics Insight',
  'beincrypto.com': 'BeInCrypto',
  'benzinga.com': 'Benzinga',
  'binance.com': 'Binance',
  'bitcoininsider.org': 'Bitcoin Insider',
  'bitcoinist.com': 'Bitcoinist',
  'blockchainreporter.net': 'Blockchain Reporter',
  'blockonomi.com': 'Blockonomi',
  'blockworks.co': 'Blockworks',
  'bloomberg.com': 'Bloomberg',
  'btcmanager.com': 'BTCManager',
  'btcnewz.com': 'BTCNewz',
  'businessinsider.com': 'Business Insider',
  'ccn.com': 'CCN',
  'coincheckup.com': 'CoinCheckup',
  'coincodex.com': 'CoinCodex',
  'coindesk.com': 'CoinDesk',
  'coingape.com': 'CoinGape',
  'coingecko.com': 'CoinGecko',
  'coinmarketcap.com': 'CoinMarketCap',
  'coinpaper.com': 'Coinpaper',
  'coinpedia.org': 'Coinpedia',
  'coinquora.com': 'CoinQuora',
  'coinspeaker.com': 'Coinspeaker',
  'cointelegraph.com': 'Cointelegraph',
  'crypto-economy.com': 'Crypto Economy',
  'crypto-news-flash.com': 'Crypto News Flash',
  'crypto-news.net': 'Crypto-News.net',
  'crypto.news': 'crypto.news',
  'cryptobriefing.com': 'Crypto Briefing',
  'cryptodaily.co.uk': 'Crypto Daily',
  'cryptonews.com': 'Cryptonews',
  'cryptonews.net': 'CryptoNews.net',
  'cryptopolitan.com': 'Cryptopolitan',
  'cryptopotato.com': 'CryptoPotato',
  'cryptoslate.com': 'CryptoSlate',
  'cryptotimes.io': 'The Crypto Times',
  'cryptowisser.com': 'Cryptowisser',
  'dailycoin.com': 'DailyCoin',
  'dailyhodl.com': 'The Daily Hodl',
  'decrypt.co': 'Decrypt',
  'dlnews.com': 'DL News',
  'entrepreneur.com': 'Entrepreneur',
  'finance.yahoo.com': 'Yahoo Finance',
  'financefeeds.com': 'FinanceFeeds',
  'financemagnates.com': 'Finance Magnates',
  'finbold.com': 'Finbold',
  'forbes.com': 'Forbes',
  'hackernoon.com': 'HackerNoon',
  'ihodl.com': 'iHodl',
  'investing.com': 'Investing.com',
  'investingcube.com': 'InvestingCube',
  'invezz.com': 'Invezz',
  'knowtechie.com': 'KnowTechie',
  'kucoin.com': 'KuCoin',
  'marketwatch.com': 'MarketWatch',
  'micky.com.au': 'Micky',
  'mpost.io': 'Mpost',
  'nasdaq.com': 'Nasdaq',
  'news.bitcoin.com': 'Bitcoin.com News',
  'newsbtc.com': 'NewsBTC',
  'nextbigfuture.com': 'NextBigFuture',
  'orbs.com': 'Orbs',
  'reddit.com': 'Reddit',
  'theblock.co': 'The Block',
  'thedefiant.io': 'The Defiant',
  'thenewscrypto.com': 'TheNewsCrypto',
  'thestreet.com': 'TheStreet',
  'tokenpost.com': 'TokenPost',
  'tradingview.com': 'TradingView',
  'twitter.com': 'X',
  'u.today': 'U.Today',
  'zycrypto.com': 'ZyCrypto',
}

/**
 * The host a mention is from. A few CMS entries are Google redirect links
 * (`google.com/url?q=<article>`); those are from the article's host, not
 * Google's. `null` for a URL that does not parse.
 */
function articleHost(url: string): string | null {
  let parsed: URL
  try {
    parsed = new URL(url)
  } catch {
    return null
  }
  const target = parsed.hostname.replace(/^www\./, '') === 'google.com' && parsed.searchParams.get('q')
  if (target && target !== url) return articleHost(target)
  return parsed.hostname.toLowerCase().replace(/^www\./, '')
}

/** Every host a lookup tries, longest first: `a.b.com`, then `b.com`. */
function hostCandidates(host: string): string[] {
  const labels = host.split('.')
  return labels.slice(0, -1).map((_, i) => labels.slice(i).join('.'))
}

/** The publication a mention is from, from its URL; its domain when unnamed. */
export function publisherName(url: string): string {
  const host = articleHost(url)
  if (!host) return ''
  for (const candidate of hostCandidates(host)) {
    const name = PUBLISHERS[candidate]
    if (name) return name
  }
  return host
}

/** Whether `PUBLISHERS` names the mention's publication. */
export function hasPublisherName(url: string): boolean {
  const host = articleHost(url)
  return host !== null && hostCandidates(host).some((candidate) => candidate in PUBLISHERS)
}

const DATE_LOCALES: Record<Locale, string> = { en: 'en-US', ko: 'ko-KR', ja: 'ja-JP' }

/**
 * A mention's date as the reference writes it: "Nov 18, 2026",
 * "2026년 11월 18일", "2026年11月18日". In UTC, because Contentful stores the
 * day as midnight UTC and the page is rendered on a server whose zone is not
 * the reader's.
 */
export function mentionDate(date: string, locale: Locale): string {
  return new Intl.DateTimeFormat(DATE_LOCALES[locale], {
    year: 'numeric',
    month: locale === 'en' ? 'short' : 'long',
    day: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(date))
}

/**
 * The page numbers the pager shows around `current`, e.g. for page 7 of 27:
 * 1 … 6 7 8 … 27. The ends stay one click away; `gap` is an ellipsis.
 */
export function pageItems(current: number, total: number): (number | 'gap')[] {
  const pages = [...new Set([1, current - 1, current, current + 1, total])]
    .filter((page) => page >= 1 && page <= total)
    .sort((a, b) => a - b)
  const items: (number | 'gap')[] = []
  for (const page of pages) {
    const previous = items[items.length - 1]
    if (typeof previous === 'number' && page - previous > 1) items.push('gap')
    items.push(page)
  }
  return items
}

/** Highest page number a route accepts; past it a URL is a 404, not a Contentful error. */
const MAX_PAGE = 10_000

/**
 * The page number in `/news/page/[n]/`, or `null` for anything that is not a
 * page 2 or later: `1` (that is `/news/`), `0`, `2.5`, `abc`, `02`, and values
 * too large to multiply into a valid Contentful `skip`.
 */
export function parseNewsPage(raw: string): number | null {
  if (!/^[1-9][0-9]{0,5}$/.test(raw)) return null
  const page = Number(raw)
  return page >= 2 && page <= MAX_PAGE ? page : null
}
