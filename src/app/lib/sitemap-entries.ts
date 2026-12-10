import type { MetadataRoute } from 'next'
import { getAllPostRefs, getMediaSummary, MEDIA_PER_PAGE, POSTS_PER_PAGE } from './api'
import { HOME_PATH, blogPagePath, encodedPostPath, newsPagePath } from './routes'
import { absoluteUrl } from './site'
import { isArchived, translatedLocalesFor } from '@/i18n/availability'
import { MARKETING_PAGE_PATHS } from '@/content/pages'
import { WHITE_PAPERS } from '@/content/pages/white-papers'
import { DEFAULT_LOCALE, localePath } from '@/i18n/locales'
import { TEMPORARY_REDIRECTS } from '@/lib/redirects'

/*
 * Rendered by `app/sitemap.xml/route.ts`, an ISR route handler rather than a
 * `sitemap.ts` metadata route so it controls its own headers. It is refreshed
 * by the Contentful webhook when a post or media mention is published, with a
 * daily regeneration as the fallback, so the sitemap lists new posts without
 * any request being able to reach Contentful.
 */

/**
 * Covers what exists today: the home page, the paginated blog index, and every
 * published post.
 *
 * Marketing pages come from MARKETING_PAGE_PATHS, so a page added in Phase 3
 * appears here automatically — in each locale it is genuinely translated into.
 *
 * hreflang is not declared here. Each localised page carries its own
 * `<link rel="alternate">` set via `localeAlternates`, which is equivalent for
 * crawlers and keeps one source of truth — the availability map — rather than
 * restating the relationships in a second place that can drift.
 *
 * All paths come from `lib/routes` so they carry the trailing slash that
 * `trailingSlash: true` makes canonical. Emitting the slashless form here would
 * hand crawlers a URL that 308s on every request.
 */
export async function sitemapEntries(): Promise<MetadataRoute.Sitemap> {
  const posts = await getAllPostRefs()
  // Modification time, not newest article date. The news pages change when an
  // older mention is edited or a backdated one is added, neither of which moves
  // the newest `fields.date` — matching how the blog entries below use
  // sys.updatedAt.
  const { total: mediaTotal, lastModified: lastMediaChange } = await getMediaSummary()

  // Newest MODIFICATION across the archive, not newest publish date — the
  // listing pages change whenever any post on them changes.
  const lastArchiveChange =
    posts.length > 0 ? new Date(Math.max(...posts.map((p) => new Date(p.updatedAt).getTime()))) : new Date()
  const totalPages = Math.max(1, Math.ceil(posts.length / POSTS_PER_PAGE))

  // Only locales whose landing copy is genuinely translated. English and the
  // preserved Japanese/Korean landings are indexable; other placeholder pages
  // remain excluded by the availability map below.
  const home: MetadataRoute.Sitemap = translatedLocalesFor(HOME_PATH).map((locale) => ({
    url: absoluteUrl(localePath(locale, HOME_PATH)),
    lastModified: lastArchiveChange,
    changeFrequency: 'weekly' as const,
    // English is the entry point and the x-default target; the translations are
    // secondary.
    priority: locale === DEFAULT_LOCALE ? 1 : 0.9,
  }))

  // Marketing pages, in each locale whose copy is genuinely translated. A
  // locale still rendering the English placeholder is `noindex`, so listing it
  // would advertise a URL we are simultaneously asking crawlers to ignore.
  const marketingPages: MetadataRoute.Sitemap = MARKETING_PAGE_PATHS.filter(
    (path) => !isArchived(path) && !TEMPORARY_REDIRECTS.some(({ from }) => from === path)
  ).flatMap((path) =>
    translatedLocalesFor(path).map((locale) => ({
      url: absoluteUrl(localePath(locale, `${path}/`)),
      lastModified: lastArchiveChange,
      changeFrequency: 'monthly' as const,
      // Product pages are the commercial point of the site, so they rank above
      // the blog archive but below the home page.
      priority: 0.9,
    }))
  )

  // Detail routes are not in MARKETING_PAGE_PATHS. Include every translated
  // wrapper, even when its downloadable PDF remains the original document.
  const whitePapers: MetadataRoute.Sitemap = WHITE_PAPERS.flatMap((paper) => {
    const path = `/white-papers/${paper.slug}/`
    return translatedLocalesFor(path).map((locale) => ({
      url: absoluteUrl(localePath(locale, path)),
      lastModified: lastArchiveChange,
      changeFrequency: 'yearly' as const,
      priority: 0.5,
    }))
  })

  // Page 1 is /blog/, not /blog/page/1/ — blogPagePath enforces that, so there
  // is exactly one URL per page of results and no self-duplicate.
  const blogPages: MetadataRoute.Sitemap = Array.from({ length: totalPages }, (_, index) => ({
    url: absoluteUrl(blogPagePath(index + 1)),
    lastModified: lastArchiveChange,
    changeFrequency: 'weekly' as const,
    // Later pages are older content and matter less than the first.
    priority: index === 0 ? 0.8 : 0.4,
  }))

  const postEntries: MetadataRoute.Sitemap = posts.map((post) => ({
    url: absoluteUrl(encodedPostPath(post.slug)),
    lastModified: new Date(post.updatedAt),
    changeFrequency: 'yearly',
    priority: 0.6,
  }))

  // Media mention pages, in each locale the archive is translated into (all
  // three since RB-17: the chrome is translated, the headlines stay as
  // published). The mentions themselves are NOT listed: each links out to a
  // publisher and has no URL of ours to index.
  const newsPageCount = Math.max(1, Math.ceil(mediaTotal / MEDIA_PER_PAGE))
  const newsPages: MetadataRoute.Sitemap = translatedLocalesFor(newsPagePath(1)).flatMap((locale) =>
    Array.from({ length: newsPageCount }, (_, index) => ({
      url: absoluteUrl(localePath(locale, newsPagePath(index + 1))),
      lastModified: lastMediaChange ?? lastArchiveChange,
      changeFrequency: 'weekly' as const,
      priority: index === 0 ? 0.7 : 0.3,
    }))
  )

  // `/governance/` is a marketing page, listed above in each locale. The
  // English-only `/governance-blog/` index it replaced is a redirect now (RB-13).
  return [...home, ...marketingPages, ...whitePapers, ...blogPages, ...newsPages, ...postEntries]
}
