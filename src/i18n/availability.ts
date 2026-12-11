import { absoluteUrl } from '@/app/lib/site'
import { WHITE_PAPERS } from '@/content/pages/white-papers'
import { DEFAULT_LOCALE, LOCALES, localePath, type Locale } from './locales'

/**
 * Whether a locale's version of a page is a real translation or a stand-in.
 *
 *  - `translated` — the page has genuine copy in that language. Safe to
 *    advertise to search engines as an alternate and to list in the sitemap.
 *  - `placeholder` — the route exists and is reachable, but the body is English
 *    awaiting Phase 3. Reachable, but NOT indexable and NOT an hreflang
 *    alternate.
 *
 * The distinction exists because "the page exists" and "the page is a
 * translation" are different questions, and conflating them produces a specific
 * SEO failure: declaring hreflang between two URLs that serve the same English
 * text tells Google they are translations of each other. Google checks, finds
 * near-duplicates, and responds by ignoring the hreflang set or collapsing one
 * URL into the other — the opposite of what the annotation was for.
 *
 * That failure is easy to walk into here, because the legacy site is full of it:
 * `jp/dtwap` exists as a directory but its copy is byte-for-byte the English
 * page. Directory presence is not evidence of translation, so this map records
 * what we have actually built and in what state.
 */
type LocaleStatus = 'translated' | 'placeholder'

/**
 * Keys are locale-independent paths (what `splitLocale` returns).
 *
 * A path absent from this map is English-only, which is the safe default: the
 * selector will not offer a locale we cannot serve.
 *
 * `/jp/` preserves its translated legacy landing. Korean now uses the refreshed
 * English layout with freshly translated Korean copy. Only the four excluded legal
 * pages remain Korean placeholders.
 *
 * `/news` covers its later pages too (`PAGINATED`): the press archive is
 * translated chrome around headlines that stay as published (SPEC RB-17), the
 * same in every language.
 */
const AVAILABILITY: Record<string, Partial<Record<Locale, LocaleStatus>>> = {
  '/venues': { en: 'translated', ko: 'translated' },
  '/tetra-orbs-staking-wallet-tutorial': { en: 'translated', ko: 'translated' },
  '/terms-of-use': { en: 'translated', ko: 'placeholder' },
  '/security-and-audits': { en: 'translated', ja: 'translated', ko: 'translated' },
  '/orbs-ecosystem-grant-program-terms-and-conditions': { en: 'translated', ko: 'translated' },
  '/news': { en: 'translated', ja: 'translated', ko: 'translated' },
  '/liquidity-hub-terms-of-use': { en: 'translated', ko: 'translated' },
  '/institutional': { en: 'translated', ja: 'translated', ko: 'translated' },
  '/dspot': { en: 'translated', ja: 'translated', ko: 'translated' },
  '/cookies': { en: 'translated', ko: 'placeholder' },
  '/accessibility-declaration': { en: 'translated', ko: 'placeholder' },
  '/challenge': { en: 'translated', ja: 'translated', ko: 'translated' },
  '/': { en: 'translated', ja: 'translated', ko: 'translated' },
  '/dtwap': { en: 'translated', ja: 'placeholder', ko: 'translated' },
  '/dlimit': { en: 'translated', ja: 'placeholder', ko: 'translated' },
  '/dsltp': { en: 'translated', ko: 'translated' },
  '/dperps': { en: 'translated', ja: 'translated', ko: 'translated' },
  '/liquidity-hub': { en: 'translated', ja: 'placeholder', ko: 'translated' },
  '/agentic': { en: 'translated', ja: 'translated', ko: 'translated' },
  '/ai/skills': { en: 'translated', ja: 'placeholder', ko: 'translated' },
  '/ai/skills/spot-advanced-swap-orders': { en: 'translated', ja: 'placeholder', ko: 'translated' },
  '/privacy-policy': { en: 'translated', ja: 'translated', ko: 'placeholder' },
  '/faq': { en: 'translated', ja: 'translated', ko: 'translated' },
  '/dtwap-and-dlimit-faq': { en: 'translated', ko: 'translated' },
  '/white-papers': { en: 'translated', ja: 'translated', ko: 'translated' },
  '/overview': { en: 'translated', ja: 'translated', ko: 'translated' },
  '/ecosystem': { en: 'translated', ja: 'translated', ko: 'translated' },
  '/execution-services': { en: 'translated', ja: 'translated', ko: 'translated' },
  '/pos': { en: 'translated', ja: 'translated', ko: 'translated' },
  '/governance': { en: 'translated', ja: 'translated', ko: 'translated' },
  '/smart-contracts': { en: 'translated', ja: 'translated', ko: 'translated' },
  '/dtwap-dlimit-disclaimer': { en: 'translated', ko: 'translated' },
  '/ORBS-NFT-CONTEST-OFFICIAL-RULES': { en: 'translated', ja: 'placeholder', ko: 'translated' },
  '/notifications': { en: 'translated', ja: 'placeholder', ko: 'translated' },
  '/brand-assets': { en: 'translated', ja: 'translated', ko: 'translated' },
  '/oip10-burn': { en: 'translated', ja: 'translated', ko: 'translated' },
  '/contact': { en: 'translated', ja: 'translated', ko: 'translated' },
  '/ton-access': { en: 'translated', ja: 'placeholder', ko: 'translated' },
  '/ton-vote': { en: 'translated', ja: 'placeholder', ko: 'translated' },
}

// Korean detail titles and abstracts are translated; the linked PDF files retain their published language.
for (const paper of WHITE_PAPERS) {
  AVAILABILITY[`/white-papers/${paper.slug}`] = { en: 'translated', ko: 'translated' }
}

/**
 * Paths where the language selector is hidden entirely.
 *
 * The blog is English-only and always will be: the legacy site has no
 * Japanese or Korean blog (its Japanese navbar links out to
 * `orbs-japan-community.medium.com`, and the Korean one to `blog.naver.com/orbskorea`),
 * and Contentful has a single `en-US` locale. Offering a language switch that can
 * only take you off the article you are reading is worse than offering none.
 * The press archive used to be listed here too; since RB-17 its chrome is
 * translated, so it has a selector like any other page.
 */
const SELECTOR_HIDDEN_PREFIXES = ['/blog'] as const

/**
 * Later pages of a paginated listing, and the page whose availability they
 * share: `/news/page/7` is in every language `/news` is, because the listing's
 * pages are the same in each.
 */
const PAGINATED: readonly [RegExp, string][] = [[/^\/news\/page\/[1-9][0-9]*$/, '/news']]

/** The availability entry for a path: its own, or its listing's (`PAGINATED`). */
function entryFor(pathname: string): Partial<Record<Locale, LocaleStatus>> | undefined {
  const path = normalize(pathname)
  const listing = PAGINATED.find(([pattern]) => pattern.test(path))?.[1]
  return AVAILABILITY[listing ?? path]
}

/** Every locale the page is reachable in, translated or not. Drives the selector. */
export function localesFor(pathname: string): readonly Locale[] {
  const entry = entryFor(pathname)

  if (!entry) {
    return [DEFAULT_LOCALE]
  }

  return LOCALES.filter((locale) => entry[locale] !== undefined)
}

/**
 * Only the locales whose copy is genuinely translated. Drives hreflang and the
 * sitemap — the two places where claiming a translation that is not one is
 * actively harmful.
 */
export function translatedLocalesFor(pathname: string): readonly Locale[] {
  const entry = entryFor(pathname)

  if (!entry) {
    return [DEFAULT_LOCALE]
  }

  return LOCALES.filter((locale) => entry[locale] === 'translated')
}

/** Whether this locale's version of the page is still an English stand-in. */
export function isPlaceholder(pathname: string, locale: Locale): boolean {
  return entryFor(pathname)?.[locale] === 'placeholder'
}

/**
 * `robots` metadata for a localised page.
 *
 * Placeholder pages are `noindex, follow`. Two opposing risks meet here and both
 * are real:
 *
 *  - Indexed as they are, `/jp/` and `/ko/` are English near-duplicates of `/`.
 *    Google collapses them, and any hreflang set naming them is discarded.
 *  - Left `noindex` past the DNS cutover (#39), the migration would actively
 *    deindex two legacy entry-point URLs that have been indexed for years.
 *
 * So `noindex` is right until the pages have real copy and wrong the moment they
 * do. It is derived from the SAME map entry that drives hreflang and the
 * sitemap rather than hand-written on each page: flipping `placeholder` to
 * `translated` in Phase 3 updates all three at once, with no second place to
 * remember.
 *
 * The residual risk is a scheduling one, not a code one — cutting over before
 * Phase 3 finishes. That belongs on the pre-cutover URL audit (#38).
 */
/**
 * Pages kept at their URLs for the record, but not advertised.
 *
 * The NFT contest ran in 2021 and is over. The rules are not operative, so
 * nothing should be steered towards them — but deleting the rules of a contest
 * you actually ran is the kind of thing that is only ever noticed on the day
 * somebody disputes it. The URL keeps working and stops appearing in search.
 *
 * `follow` stays true: the document links to real pages and there is no reason
 * to strand them.
 *
 * Distinct from a `placeholder` locale, which is about a translation that does
 * not exist. This is about a page whose SUBJECT has expired, in every language.
 */
const ARCHIVED_PATHS = new Set([
  '/ORBS-NFT-CONTEST-OFFICIAL-RULES',
  '/challenge',
  '/tetra-orbs-staking-wallet-tutorial',
])

/** Whether a path is kept for the record rather than advertised. */
export function isArchived(pathname: string): boolean {
  return ARCHIVED_PATHS.has(normalize(pathname))
}

export function placeholderRobots(pathname: string, locale: Locale) {
  // Archived first: it applies in every locale, including ones where the page
  // is a real translation and `isPlaceholder` would say nothing.
  if (isArchived(pathname)) {
    return { index: false, follow: true }
  }

  if (!isPlaceholder(pathname, locale)) {
    return undefined
  }

  // `follow` so link equity still flows through to whatever the page links to.
  return { index: false, follow: true }
}

/**
 * Blog posts live at the root (`/Some-Post/`), so "is this a post?" cannot be
 * answered from the path shape alone — anything not in the availability map and
 * not a known section could be one. Both cases resolve the same way, though: no
 * locale variants, so no selector.
 */
export function shouldShowSelector(pathname: string): boolean {
  const path = normalize(pathname)

  if (SELECTOR_HIDDEN_PREFIXES.some((prefix) => path === prefix || path.startsWith(`${prefix}/`))) {
    return false
  }

  return localesFor(path).length > 1
}

/**
 * Where the selector should send you for a given locale.
 *
 * Uses reachability, not translation status: a placeholder page is still a real
 * page a reader asked for. Falls back to the English URL when the page does not
 * exist in that locale at all, rather than minting a localised URL that serves
 * English. One page, one URL — no duplicate for search engines to reconcile.
 */
export function localeHref(pathname: string, target: Locale): string {
  // Resolve availability from the path, not the query/fragment. Keep the
  // trailing slash before the fragment so /#products never becomes /#products/.
  const suffixAt = pathname.search(/[?#]/)
  const suffix = suffixAt === -1 ? '' : pathname.slice(suffixAt)
  const path = normalize(suffixAt === -1 ? pathname : pathname.slice(0, suffixAt))
  const locale = localesFor(path).includes(target) ? target : DEFAULT_LOCALE

  return `${localePath(locale, withTrailingSlash(path))}${suffix}`
}

/**
 * `alternates` metadata for a page: a self-referential canonical, plus hreflang
 * entries for the locales the page is genuinely translated into.
 *
 * When nothing else is translated the `languages` map is omitted rather than
 * emitted with a single self-referential entry, which says nothing and invites
 * the reader to think the relationship was considered and found empty.
 */
export function localeAlternates(pathname: string, locale: Locale) {
  const path = withTrailingSlash(normalize(pathname))
  const translated = translatedLocalesFor(path)
  const canonical = absoluteUrl(localePath(locale, path))

  if (translated.length < 2) {
    return { canonical }
  }

  const languages = Object.fromEntries(
    // The hreflang value is a BCP 47 tag, so Japanese is `ja` even though its
    // URL segment is the legacy `/jp/`.
    translated.map((candidate) => [candidate, absoluteUrl(localePath(candidate, path))])
  )

  return {
    canonical,
    languages: {
      ...languages,
      // Tells search engines which URL to serve when no listed language matches
      // the user's. Without it they pick one, and it may not be English.
      'x-default': absoluteUrl(localePath(DEFAULT_LOCALE, path)),
    },
  }
}

/**
 * Strips the trailing slash for map lookups and prefix comparisons. The root
 * stays `/`, so it is never reduced to the empty string.
 */
function normalize(pathname: string): string {
  if (pathname === '/') {
    return pathname
  }

  return pathname.endsWith('/') ? pathname.slice(0, -1) : pathname
}

/**
 * Restores the trailing slash before a path becomes a URL. `trailingSlash: true`
 * is set in next.config.mjs, so the slashless form 308s on every request — a
 * canonical or hreflang pointing at it hands crawlers a redirect.
 */
function withTrailingSlash(pathname: string): string {
  return pathname.endsWith('/') ? pathname : `${pathname}/`
}
