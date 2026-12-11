import { MARKETING_PAGE_PATHS } from '@/content/pages'
import { LOCALE_SEGMENTS } from '@/i18n/locales'

/**
 * Single source of truth for content URL shapes.
 *
 * Blog posts live at the root (`/<slug>/`), matching the legacy Cuttlebelle
 * site — `prebuild.sh` there flattens `content/blog/*` up to `content/` before
 * the build, so posts are not served under `/blog/`.
 *
 * **Every path here ends with a trailing slash**, because `trailingSlash: true`
 * is set in next.config.mjs to match production. That is not cosmetic:
 * `revalidatePath()` keys off the exact runtime pathname, so a slashless path
 * here silently invalidates nothing and leaves stale HTML live until the 1h
 * fallback. Same for canonical URLs, which would otherwise point at a URL that
 * 308s.
 */
export function postPath(slug: string): string {
  return `/${slug}/`
}

/**
 * Root segments that belong to the app, not to the archive.
 *
 * Posts are served from the root, so a post slugged `blog`, `jp` or `ko`
 * collides with a real route. Next resolves static segments ahead of `[slug]`,
 * so the app wins silently: the post never renders, but `generateStaticParams`
 * and the sitemap still advertise its URL. The result is a sitemap entry
 * pointing at a page that is not the post it claims to be.
 *
 * Slugs come from Contentful and editors can type anything, so this cannot be
 * prevented upstream — only detected where the archive is enumerated.
 *
 * Locale segments and marketing page paths are both derived rather than
 * restated, so adding a locale or a page cannot forget to reserve it. Marketing
 * pages are the growing half: every page Phase 3 adds is another root segment a
 * post could collide with.
 */
export const RESERVED_ROOT_SEGMENTS: ReadonlySet<string> = new Set([
  ...Object.values(LOCALE_SEGMENTS).filter((segment) => segment !== ''),
  // First segment only — `/white-papers/dTWAP` reserves `white-papers`, which
  // is what a root-level post slug would actually collide with.
  ...MARKETING_PAGE_PATHS.map((path) => path.split('/')[1]),
  'blog',
  'news',
  // A redirect to `/governance/` now (RB-13), and redirects run before
  // `[slug]`, so a post slugged this would never render.
  'governance-blog',
  'api',
  // Metadata routes and Next's own namespace.
  'sitemap.xml',
  'robots.txt',
  'favicon.ico',
  '_next',
])

/**
 * Matched case-sensitively, because Next's routing is: a post slugged `JP` does
 * NOT collide with `/jp/`, and must not be dropped as if it did.
 */
export function isReservedRootSlug(slug: string): boolean {
  return RESERVED_ROOT_SEGMENTS.has(slug)
}

/**
 * Same path, percent-encoded — use this anywhere the value becomes a URI:
 * a `Location` header, a sitemap `<loc>`, a canonical link, an RSS `<link>`.
 *
 * Two live legacy slugs contain U+200A hair spaces. Emitted raw they are an
 * IRI, not a URI: strict clients cannot request them without encoding first,
 * so crawlers may skip or reject those posts.
 *
 * Two live legacy slugs contain U+200A hair spaces, and a `Location` header is
 * a ByteString: any code point above 255 throws rather than degrading.
 *
 *   new Headers({ location: '/an-introduction - a-talk/' })
 *   -> TypeError: ... character at index 16 has a value of 8202
 *
 * So previewing either of those posts would 500. `revalidatePath()` is a
 * different matter and takes the raw form from `postPath` — it matches against
 * the pathname Next generated from `generateStaticParams`, not a header.
 */
export function encodedPostPath(slug: string): string {
  return `/${encodeURIComponent(slug)}/`
}

/**
 * The post slug from a `[slug]` route param, which is the reverse of
 * `encodedPostPath`: Next hands an on-demand route its param still
 * percent-encoded, so `Orbs-Farming-&-…` arrives as `Orbs-Farming-%26-…` and
 * the hair-space slugs as `…%E2%80%8A…`. Looked up as-is, those posts 404
 * (#416). A prerendered param is already decoded, and decoding it again
 * changes nothing; a slug that is not valid percent-encoding is returned as
 * it came.
 */
export function slugFromParam(param: string): string {
  try {
    return decodeURIComponent(param)
  } catch {
    return param
  }
}

export const BLOG_INDEX_PATH = '/blog/'
/** Not under trailingSlash — a file, not a page route. */
export const RSS_PATH = '/blog/rss.xml'
export const HOME_PATH = '/'

/**
 * Page 1 lives at `/blog/` rather than `/blog/page/1/`, so there is exactly one
 * URL for it. Emitting both would split ranking signals between duplicates.
 */
export function blogPagePath(pageNumber: number): string {
  return pageNumber <= 1 ? BLOG_INDEX_PATH : `${BLOG_INDEX_PATH}page/${pageNumber}/`
}

/**
 * The route pattern, not a concrete URL. Passed to `revalidatePath(path, 'page')`
 * to invalidate every generated page of the archive at once.
 *
 * Publishing a post shifts every later post down, so a single publish changes
 * all N archive pages — not just the first. Targeting them individually would
 * mean fetching the page count on every webhook.
 */
export const BLOG_PAGE_ROUTE = '/blog/page/[n]'

/**
 * Not under trailingSlash — it is a file, not a page route.
 *
 * ISR; the webhook revalidates it on publish. robots.txt advertises it too.
 */
export const SITEMAP_PATH = '/sitemap.xml'

/**
 * The ISR route handlers that list posts, as route FILES for
 * `revalidatePath(route, 'layout')` — not as URLs.
 *
 * Next tags a route handler's render with its pathname plus the trailing slash
 * `trailingSlash: true` adds (`_N_T_/blog/rss.xml/`), but `revalidatePath()`
 * strips the trailing slash before building its tag (`_N_T_/blog/rss.xml`), so
 * revalidating either URL spelling matches nothing. Every render also carries
 * `_N_T_/<route file>/layout`, which `revalidatePath(route, 'layout')` builds
 * exactly. Pages do not have this problem: their pathname tag has no slash.
 */
export const XML_FEED_ROUTES = ['/(en)/blog/rss.xml', SITEMAP_PATH] as const

/**
 * Press coverage. `/news` is the legacy URL and is linked from the navbar and
 * footer as "Media" — it must not move.
 */
export const NEWS_INDEX_PATH = '/news/'

/** Page 1 lives at /news/, mirroring blogPagePath. */
export function newsPagePath(pageNumber: number): string {
  return pageNumber <= 1 ? NEWS_INDEX_PATH : `${NEWS_INDEX_PATH}page/${pageNumber}/`
}

/** Route pattern for revalidatePath(path, 'page'). */
export const NEWS_PAGE_ROUTE = '/news/page/[n]'
