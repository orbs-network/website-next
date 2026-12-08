import Link from 'next/link'
import { getTranslations } from 'next-intl/server'
import type { ReactNode } from 'react'
import type { NavLinkDef } from '@/app/components/rebuild/header/nav-model'
import { DiscordIcon, GithubIcon, SnapshotIcon, TelegramIcon, XIcon, YoutubeIcon } from '@/components/icons'
import type { IconBaseProps } from '@/components/icons'
import { socialHrefForLocale } from '@/content/shared/socials'
import { localeHref } from '@/i18n/availability'
import type { Locale } from '@/i18n/locales'
import { linkHref, richTags, textTags } from '@/i18n/rebuild/rich'
import { textLang } from '@/i18n/script'
import { BackToTop } from './back-to-top'
import { ExternalIcon } from './external-icon'
import {
  FOOTER_COLUMNS,
  FOOTER_LEGAL,
  FOOTER_SOCIALS,
  NETWORK_STATUS_URL,
  type FooterColumnDef,
  type SocialKey,
} from './footer-model'
import { FooterStatus } from './footer-status'

const SOCIAL_ICONS: Record<SocialKey, React.ComponentType<IconBaseProps>> = {
  x: XIcon,
  github: GithubIcon,
  telegram: TelegramIcon,
  discord: DiscordIcon,
  youtube: YoutubeIcon,
  snapshot: SnapshotIcon,
}

const EXTERNAL = { target: '_blank', rel: 'noopener' } as const

/**
 * The site footer (SPEC RB-04), on every page: the rebuilt ones and the ones
 * that keep their current templates until they are ported.
 *
 * A server component, like the header: the catalog and its tag specs stay on
 * the server. The two client parts are the live staking figure in the blurb
 * (`LiveStat`, through the catalog's `staking` tag) and the status line.
 *
 * Layout and colours are in globals.css (`.rb-footer`), transcribed from the
 * reference's footer rules so the two can be compared line by line.
 */
export async function SiteFooter({ locale }: { locale: Locale }) {
  const t = await getTranslations({ locale, namespace: 'rb.common' })
  const text = (key: string) => t.markup(key, textTags(locale, 'common', key))

  const link = (def: NavLinkDef): ReactNode => {
    const plain = 'key' in def.label ? text(def.label.key) : def.label.name
    const lang = textLang(plain, locale)
    const href = linkHref(locale, def.to)
    if ('route' in def.to) {
      return (
        <Link href={href} lang={lang}>
          {plain}
        </Link>
      )
    }
    return (
      <a href={href} lang={lang} {...EXTERNAL}>
        {plain}
        <ExternalIcon />
      </a>
    )
  }

  const column = (def: FooterColumnDef): ReactNode => {
    const heading = text(def.heading)
    return (
      <nav key={def.key} aria-labelledby={`ft-${def.key}`}>
        <h2 id={`ft-${def.key}`} lang={textLang(heading, locale)}>
          {heading}
        </h2>
        <ul>
          {def.links.map((l, i) => (
            <li key={i}>{link(l)}</li>
          ))}
        </ul>
      </nav>
    )
  }

  const blurb = text('footer.blurb')
  const homeLabel = text('header.homeLabel')
  const live = text('footer.networkLive')
  const backToTop = text('footer.backToTop')

  return (
    <>
      <BackToTop label={backToTop} lang={textLang(backToTop, locale)} />
      <footer className="rb rb-footer">
        <div className="mx-auto w-full max-w-rb-container px-6">
          <div className="rb-ft-top">
            <Link href={localeHref('/', locale)} aria-label={homeLabel} lang={textLang(homeLabel, locale)}>
              {/* The link carries the name, so both lockups are decorative; one per theme, as in the header. */}
              {/* eslint-disable-next-line @next/next/no-img-element -- SVG: next/image would not optimise it */}
              <img src="/rebuild/brand/orbs-logo-on-light.svg" alt="" width={114} height={34} className="dark:hidden" />
              {/* eslint-disable-next-line @next/next/no-img-element -- as above */}
              <img
                src="/rebuild/brand/orbs-logo-on-dark.svg"
                alt=""
                width={114}
                height={34}
                className="hidden dark:block"
              />
            </Link>
            <p lang={textLang(blurb, locale)}>{t.rich('footer.blurb', richTags(locale, 'common', 'footer.blurb'))}</p>
          </div>

          <div className="rb-ft-grid">
            <div className="rb-ft-cols">{FOOTER_COLUMNS.filter((c) => c.key !== 'resources').map(column)}</div>
            <div className="rb-ft-res">{column(FOOTER_COLUMNS.find((c) => c.key === 'resources')!)}</div>

            <ul className="rb-ft-legal">
              <FooterStatus href={NETWORK_STATUS_URL} label={live} lang={textLang(live, locale)} />
              {FOOTER_LEGAL.map((def, i) => (
                <li key={i}>{link(def)}</li>
              ))}
            </ul>

            <div className="rb-ft-social">
              <ul>
                {FOOTER_SOCIALS.map((social) => {
                  const Icon = SOCIAL_ICONS[social.key]
                  return (
                    <li key={social.key}>
                      <a
                        href={socialHrefForLocale(social.key, social.href, locale)}
                        aria-label={social.name}
                        title={social.name}
                        lang="en"
                        {...EXTERNAL}
                      >
                        <Icon aria-hidden="true" />
                      </a>
                    </li>
                  )
                })}
              </ul>
            </div>
          </div>
        </div>
      </footer>
    </>
  )
}
