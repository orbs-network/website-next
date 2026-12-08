import Link from 'next/link'
import { getTranslations } from 'next-intl/server'
import type { ReactNode } from 'react'
import { docsUrl, PORTAL_URL } from '@/app/lib/site'
import { localeHref } from '@/i18n/availability'
import type { Locale } from '@/i18n/locales'
import { richTags, textTags } from '@/i18n/rebuild/rich'
import { textLang } from '@/i18n/script'
import { HeaderNav, type HeaderGroup, type HeaderLink } from './header-nav'
import { LanguageMenu } from './language-menu'
import { ECOSYSTEM, NAV_GROUPS, pageKey, type NavLinkDef } from './nav-model'
import { ThemeToggle } from './theme-toggle'

/**
 * The site header (SPEC RB-03), on every page: the rebuilt ones and the ones
 * that keep their current templates until they are ported.
 *
 * A server component, so the catalog and its tag specs stay on the server; the
 * client parts (menus, burger, language, theme) receive finished labels.
 *
 * The locale is a prop, as in `RootShell`: with no `[locale]` segment and no
 * middleware there is nothing for next-intl to infer it from.
 */
export async function SiteHeader({ locale }: { locale: Locale }) {
  const t = await getTranslations({ locale, namespace: 'rb.common' })
  /** Plain text: aria-labels, `lang` decisions. Drops tags and Japanese break hints. */
  const text = (key: string) => t.markup(key, textTags(locale, 'common', key))
  const rich = (key: string): ReactNode => t.rich(key, richTags(locale, 'common', key))

  const link = (def: NavLinkDef): HeaderLink => {
    const plain = 'key' in def.label ? text(def.label.key) : def.label.name
    const label = 'key' in def.label ? rich(def.label.key) : def.label.name
    const common = { label, lang: textLang(plain, locale) }
    if ('route' in def.to) {
      const href = localeHref(def.to.route, locale)
      return { ...common, href, external: false, match: pageKey(href) }
    }
    const href = 'docs' in def.to ? docsUrl(def.to.docs) : def.to.href
    return { ...common, href, external: true, arrowInCopy: def.arrowInCopy }
  }

  const groups: HeaderGroup[] = NAV_GROUPS.map((group) => {
    const label = text(`nav.${group.key}`)
    return { key: group.key, label, lang: textLang(label, locale), links: group.links.map(link) }
  })

  const cta = text('cta.setUpPerps')
  const homeLabel = text('header.homeLabel')
  const utilitiesLabel = text('header.utilitiesLabel')
  const skip = text('header.skipToContent')

  return (
    <header className="rb rb-header sticky top-0 z-[60]">
      {/*
        Visible when focused, unlike the reference's permanently `sr-only` link:
        a focused control nobody can see fails WCAG 2.4.7.
      */}
      <a
        href="#main"
        lang={textLang(skip, locale)}
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[80] focus:bg-rb-surface focus:px-4 focus:py-2 focus:text-[14px] focus:font-medium focus:text-rb-fg"
      >
        {skip}
      </a>
      <HeaderNav
        groups={groups}
        ecosystem={link(ECOSYSTEM)}
        cta={{ href: PORTAL_URL, label: cta, lang: textLang(cta, locale) }}
        labels={{ main: text('header.mainLabel'), openMenu: text('header.openMenu') }}
        logo={
          <Link
            href={localeHref('/', locale)}
            aria-label={homeLabel}
            lang={textLang(homeLabel, locale)}
            className="flex shrink-0 items-center"
            data-home-link=""
          >
            {/*
              Two files, one per theme, as Orbs supplies the lockup: the
              wordmark is dark ink on light and white on dark, and the mark's
              gradients are the same in both. The link carries the name, so the
              images are decorative.
            */}
            {/* eslint-disable-next-line @next/next/no-img-element -- SVG: next/image would not optimise it */}
            <img
              src="/rebuild/brand/orbs-logo-on-light.svg"
              alt=""
              width={94}
              height={28}
              className="h-7 w-auto max-[360px]:h-6 dark:hidden"
            />
            {/* eslint-disable-next-line @next/next/no-img-element -- as above */}
            <img
              src="/rebuild/brand/orbs-logo-on-dark.svg"
              alt=""
              width={94}
              height={28}
              className="hidden h-7 w-auto max-[360px]:h-6 dark:block"
            />
          </Link>
        }
        utilities={
          <div
            role="group"
            aria-label={utilitiesLabel}
            lang={textLang(utilitiesLabel, locale)}
            className="flex h-9 items-center [@media(max-width:75em)]:h-11"
          >
            <LanguageMenu label={text('header.language')} />
            <ThemeToggle toDark={text('header.toDark')} toLight={text('header.toLight')} />
          </div>
        }
      />
    </header>
  )
}
