import Link from 'next/link'
import { getTranslations } from 'next-intl/server'
import type { ReactNode } from 'react'
import { localeHref } from '@/i18n/availability'
import type { Locale } from '@/i18n/locales'
import { richTags, textTags } from '@/i18n/rebuild/rich'
import { textLang } from '@/i18n/script'
import { RebuildFaq } from '../faq'
import { FOOTER_SOCIALS } from '../footer/footer-model'
import { Icon } from '../line-icons'
import type { StringProps } from '../string-props'
import { FAQ_ROUTES, FAQ_SECTIONS } from './faq-model'
import { FaqNav } from './faq-nav'
import './faq.css'

const NS = 'faq'
const EXTERNAL = { target: '_blank', rel: 'noopener' } as const

/** The footer's Telegram, so the closing button and the footer cannot point at different channels. */
/**
 * The community chat in every language, as in the reference: the line above
 * says the team answers there, and the Korean and Japanese channels the
 * footer links are read-only announcements (operator's call).
 */
const TELEGRAM = FOOTER_SOCIALS.find(({ key }) => key === 'telegram')!.href

/**
 * The rebuilt FAQ page (SPEC RB-16) for `/faq/`, `/ko/faq/` and `/jp/faq/`:
 * fourteen questions in four sections, all copy from the rebuild catalog
 * (`rb.faq`, plus `rb.common` for the breadcrumb's page name).
 *
 * A server component. The answers are native `<details>` (`RebuildFaq`), and
 * the only client island is the section nav's current marker (`FaqNav`).
 *
 * Layout is faq.css, transcribed from the reference. It relies on this element
 * sitting directly in `<main>` and on the sections being its direct children,
 * as they are in the reference. The inline styles are the reference's own,
 * kept inline because its stylesheets match on some of them.
 */
export async function RebuildFaqPage({ locale }: { locale: Locale }) {
  const t = await getTranslations({ locale, namespace: `rb.${NS}` })
  const common = await getTranslations({ locale, namespace: 'rb.common' })
  const text = (key: string) => t.markup(key, textTags(locale, NS, key))
  const rich = (key: string): ReactNode => t.rich(key, richTags(locale, NS, key))
  /** The language of one string, when it differs from the page's (#103). */
  const lang = (key: string) => textLang(text(key), locale)
  const s = (key: string): StringProps => ({ lang: lang(key), children: rich(key) })
  const commonS = (key: string): StringProps => {
    const value = common.markup(key, textTags(locale, 'common', key))
    return { lang: textLang(value, locale), children: value }
  }
  const route = (path: string) => localeHref(path, locale)

  return (
    <div className="rb rb-faq">
      <section className="hero dots ip-hero" style={{ paddingBottom: 40 }}>
        <div className="rb-wrap">
          <nav className="breadcrumb" aria-label={text('hero.breadcrumbLabel')} lang={lang('hero.breadcrumbLabel')}>
            <Link href={route(FAQ_ROUTES.home)} {...s('hero.breadcrumbHome')} />
            <span aria-hidden="true">/</span>
            <span {...commonS('nav.faq')} />
          </nav>
          <span className="eyebrow accent" {...s('hero.eyebrow')} />
          <h1 style={{ maxWidth: '16ch' }} {...s('hero.title')} />
          <p className="lead" style={{ marginTop: 24 }} {...s('hero.lead')} />
        </div>
      </section>

      <section className="section" style={{ paddingTop: 10 }}>
        <div className="rb-wrap faq-grid">
          <div>
            <FaqNav label={text('sections.label')} lang={lang('sections.label')}>
              {FAQ_SECTIONS.map(({ id }, i) => (
                <a key={id} href={`#${id}`} aria-current={i === 0 ? 'true' : 'false'} {...s(`sections.${id}.name`)} />
              ))}
            </FaqNav>
          </div>
          <div>
            {FAQ_SECTIONS.map(({ id, items }, i) => (
              <div key={id} className="ip-faq-group ip-anchor" id={id}>
                <span className="eyebrow" {...s(`sections.${id}.eyebrow`)} />
                <RebuildFaq
                  openFirst={i === 0}
                  items={items.map((item) => ({ id: item, q: s(`items.${item}.q`), a: s(`items.${item}.a`) }))}
                />
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section closing">
        <div className="glow" />
        <div className="rb-wrap">
          <h2 {...s('closing.title')} />
          <p className="lead" {...s('closing.lead')} />
          <div className="cta-row">
            <Link className="btn btn-primary" href={route(FAQ_ROUTES.contact)} lang={lang('closing.talk')}>
              {rich('closing.talk')} <Icon name="arrow" />
            </Link>
            <a className="x-link btn btn-ghost" href={TELEGRAM} {...EXTERNAL} lang={textLang('Telegram', locale)}>
              Telegram
            </a>
          </div>
        </div>
      </section>
    </div>
  )
}
