import type { Metadata } from 'next'
import type { CSSProperties } from 'react'
import { Montserrat } from 'next/font/google'
import { NextIntlClientProvider } from 'next-intl'
import '../../globals.css'
import { ThemeProvider } from 'next-themes'
import { LOCALE_HTML_LANG, type Locale } from '@/i18n/locales'
import { getTranslations } from 'next-intl/server'
import { textLang } from '@/i18n/script'
import { Analytics } from '@/app/components/analytics/analytics'
import { localeHref } from '@/i18n/availability'
import { SiteHeader } from '@/app/components/rebuild/header/site-header'
import { PauseLoopsOffScreen } from '@/app/components/rebuild/pause-loops-off-screen'
import { SiteFooter } from '@/app/components/rebuild/footer/site-footer'
import { ScrollToTop } from './scroll-to-top'
import { siteUrl } from '@/app/lib/site'
import { socialMetadata } from '@/app/lib/social-metadata'

/*
  The variable font: one file for every weight. The rebuild uses 200 to 700
  (SPEC RB-02) and the current pages 400 to 900; listed as static weights that
  would be eight files to preload rather than one.
*/
const montserrat = Montserrat({ subsets: ['latin'] })

/**
 * Shared by the three root layouts so they cannot drift.
 *
 * Deliberately carries no `alternates`. Metadata is inherited by descendants, so
 * a canonical or hreflang set here would be wrong for every page that did not
 * override it — the blog archive would claim the home page's canonical. Pages
 * that have locale variants declare their own alternates.
 */
export const ROOT_METADATA: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: 'Orbs',
    template: '%s | Orbs',
  },
  description: 'Bringing CeFi execution to DeFi.',
  ...socialMetadata({ title: 'Orbs', description: 'Bringing CeFi execution to DeFi.' }),
}

/**
 * The `<html>`/`<body>` shell, shared by all three root layouts.
 *
 * There are three root layouts — one per locale route group — rather than a
 * single `app/layout.tsx`, because `<html lang>` can only be set by a root
 * layout and it has to differ per locale. A single root layout would have to
 * hardcode `lang="en"`, mislabelling every Japanese and Korean page: screen
 * readers would use English pronunciation rules on Korean text, and `lang` is a
 * signal search engines read.
 *
 * The cost is that moving between locales is a full document load rather than a
 * client-side transition. That is the documented behaviour of multiple root
 * layouts, and it is the right trade here — switching language is a deliberate,
 * rare action, and a reload is what the legacy site did anyway.
 */
export async function RootShell({
  locale,
  children,
  fontClassName,
  fallbackFontFamily,
}: {
  locale: Locale
  children: React.ReactNode
  /** Optional locale-specific font; English and Japanese retain Montserrat. */
  fontClassName?: string
  /** Prefer Montserrat, then this locale font for unsupported glyphs. */
  fallbackFontFamily?: string
}) {
  // Explicit locale: with no `[locale]` segment and no middleware, next-intl
  // cannot infer it. See src/i18n/request.ts.
  //
  // Resolved here rather than inside `ScrollToTop`, which is a client
  // component: reading it there would mean shipping the whole namespace in the
  // RSC payload of every page for one string.
  const t = await getTranslations({ locale, namespace: 'header' })
  const scrollToTopLabel = t('scrollToTop')

  // Same reasoning as `scrollToTopLabel`: resolved here so the `consent`
  // namespace stays out of every page's RSC payload for a banner shown once.
  const consent = await getTranslations({ locale, namespace: 'consent' })
  const consentLabels = {
    message: consent('message'),
    accept: consent('accept'),
    reject: consent('reject'),
    policyLabel: consent('policyLabel'),
    // Our own policy, through `localeHref` so it stays in the reader's
    // language. The legacy banner pointed Japanese and Korean readers at
    // `aave.com/cookie-policy` — another company's policy, live on the site
    // today.
    policyHref: localeHref('/privacy-policy', locale),
  }

  const fontFamily = fallbackFontFamily
    ? `${montserrat.style.fontFamily}, ${fallbackFontFamily}`
    : montserrat.style.fontFamily
  // `--rb-sans` names the same family for the rebuilt pages' CSS, whose `font:`
  // shorthands need a family rather than `inherit`.
  const bodyStyle = {
    '--rb-sans': fontFamily,
    ...(fallbackFontFamily ? { fontFamily } : {}),
  } as CSSProperties

  return (
    <html lang={LOCALE_HTML_LANG[locale]} suppressHydrationWarning>
      <body className={fontClassName ?? montserrat.className} style={bodyStyle}>
        {/*
          No messages are handed to the provider: no client component reads the
          catalog. Whatever goes in here is serialized into the RSC payload of
          every page, so the whole catalog would be inline in all 456
          prerendered post pages. Server components resolve strings and pass
          client components finished labels instead (the header does).

          A namespace goes in here only if a client component genuinely cannot
          take its strings as props.
        */}
        <NextIntlClientProvider locale={locale} messages={{}}>
          <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
            <SiteHeader locale={locale} />
            <main id="main">{children}</main>
            <SiteFooter locale={locale} />
            <ScrollToTop label={scrollToTopLabel} lang={textLang(scrollToTopLabel, locale)} />
            <PauseLoopsOffScreen />
          </ThemeProvider>
        </NextIntlClientProvider>
        {/* Owns the tag AND the consent banner, so the two cannot diverge. */}
        <Analytics consentLabels={consentLabels} lang={textLang(consentLabels.message, locale)} />
      </body>
    </html>
  )
}
