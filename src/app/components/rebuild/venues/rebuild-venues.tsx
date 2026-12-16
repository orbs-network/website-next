import Link from 'next/link'
import { getTranslations } from 'next-intl/server'
import { Fragment, type CSSProperties } from 'react'
import { VENUES_CALLOUTS, VENUES_CLOSING, VENUES_LINKS, VENUES_LOGOS, type VenueLogo } from '@/content/pages/venues'
import { INTEGRATION_CHAINS, INTEGRATION_COUNTS, SUSHISWAP_SLTP_CHAINS } from '@/content/shared/integrations'
import { SDK_DOCS_URL } from '@/content/shared/sdk'
import { localeHref } from '@/i18n/availability'
import type { Locale } from '@/i18n/locales'
import { textTags } from '@/i18n/rebuild/rich'
import { textLang } from '@/i18n/script'
import { Icon } from '../line-icons'
import type { StringProps } from '../string-props'
import { VenuesBowtie } from './venues-bowtie'
import './venues.css'

const EXTERNAL = { target: '_blank', rel: 'noopener' } as const

/** Venue and chain counts come from the integration inventory, never typed into the copy. */
const STATS = [
  { id: 'venues', count: INTEGRATION_COUNTS.venueCount },
  { id: 'chains', count: INTEGRATION_COUNTS.chainCount },
  { id: 'processed', count: 0 },
] as const

/** A partner wordmark: one file per theme, the theme hiding the other with `display: none`. */
function Wordmark({ logo, locale }: { logo: VenueLogo; locale: Locale }) {
  return (
    <span
      className="lg"
      role="img"
      aria-label={logo.name}
      lang={textLang(logo.name, locale)}
      style={{ '--h': `${logo.height}px` } as CSSProperties}
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- wordmark; next/image would not optimise the SVGs */}
      <img className="thm-l" src={logo.light} alt="" width={logo.width} height={logo.height} loading="lazy" />
      {/* eslint-disable-next-line @next/next/no-img-element -- the same wordmark for the dark theme */}
      <img className="thm-d" src={logo.dark} alt="" width={logo.width} height={logo.height} loading="lazy" />
    </span>
  )
}

/**
 * The Venues page ("For Exchanges & Wallets") for `/venues/` and
 * `/ko/venues/`, rebuilt on the Institutional page's system (design QA,
 * 16 Dec 2026): its section rhythm, eyebrows, heading sizes, stats band, logo
 * row, buttons and closing band, with the copy unchanged under `pages.venues`
 * (plus the shared nav label from `rb.common`). There is no Japanese page:
 * `AVAILABILITY` lists English and Korean only.
 *
 * A server component. The one moving part, the hero's bow tie, is CSS only
 * (venues.css).
 *
 * Layout is venues.css, which takes the Institutional page's rules under this
 * page's scope. It relies on this element sitting directly in `<main>` with
 * the sections as its direct children.
 */
export async function RebuildVenues({ locale }: { locale: Locale }) {
  const t = await getTranslations({ locale, namespace: 'pages.venues' })
  const common = await getTranslations({ locale, namespace: 'rb.common' })
  /** A catalog string and its language, when it differs from the page's (#103). */
  const s = (key: string, values?: Record<string, string | number>): StringProps => {
    const value = t(key, values)
    return { lang: textLang(value, locale), children: value }
  }
  const lang = (key: string) => textLang(t(key), locale)
  const nav = common.markup('footer.forExchanges', textTags(locale, 'common', 'footer.forExchanges'))
  const route = (path: string) => localeHref(path, locale)

  const talk = (
    <Link className="btn btn-primary" href={route(VENUES_LINKS.contact)} lang={lang('hero.cta')}>
      {t('hero.cta')} <Icon name="arrow" />
    </Link>
  )
  const chains = new Intl.ListFormat(locale === 'en' ? 'en-GB' : locale, { type: 'conjunction' }).format(
    SUSHISWAP_SLTP_CHAINS.map((id) => INTEGRATION_CHAINS[id].name)
  )
  const sushi = VENUES_LOGOS.find((logo) => logo.name === 'SushiSwap')
  const [intro, ...body] = t('caseStudy.body').split('\n\n')
  const closing = VENUES_CLOSING.map((id) => t(`marquee.${id}`))

  return (
    <div className="rb rb-venues">
      <section className="hero dots vn-hero">
        <div className="rb-wrap hero-grid">
          <div>
            <nav className="breadcrumb" aria-label={t('hero.breadcrumbLabel')} lang={lang('hero.breadcrumbLabel')}>
              <Link href={route(VENUES_LINKS.home)} {...s('hero.breadcrumbHome')} />
              <span aria-hidden="true">/</span>
              <span lang={textLang(nav, locale)}>{nav}</span>
            </nav>
            <span className="eyebrow accent" {...s('hero.eyebrow')} />
            <h1 {...s('hero.headline')} />
            <p className="lead" {...s('hero.intro')} />
            <div className="cta-row">
              {talk}
              <a className="x-link link-quiet" href={SDK_DOCS_URL} {...EXTERNAL} {...s('hero.secondaryCta')} />
            </div>
          </div>
          <VenuesBowtie />
        </div>
      </section>

      <section className="section tight vn-proof">
        <div className="rb-wrap">
          <div className="ip-stats">
            {STATS.map(({ id, count }) => (
              <div key={id}>
                <span className="fig" {...s(`stats.${id}.value`, { count })} />
                <div className="lbl" {...s(`stats.${id}.label`)} />
              </div>
            ))}
          </div>
          <div className="vn-logos">
            <h2 className="ip-words-cap" {...s('partners.title')} />
            <ul className="vn-logo-row">
              {VENUES_LOGOS.map((logo) => (
                <li key={logo.name}>
                  <Wordmark logo={logo} locale={locale} />
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section className="section line-top vn-case">
        <div className="rb-wrap two-col">
          <div>
            <span className="eyebrow" {...s('caseStudy.eyebrow')} />
            <h2 {...s('caseStudy.title')} />
            <p className="lead" lang={textLang(intro, locale)}>
              {intro}
            </p>
            {body.map((paragraph) => (
              <p key={paragraph} lang={textLang(paragraph, locale)}>
                {paragraph}
              </p>
            ))}
          </div>
          <div
            className="vn-card"
            role="group"
            aria-label={t('caseStudy.calloutsLabel')}
            lang={lang('caseStudy.calloutsLabel')}
          >
            <div className="hd">
              {sushi && <Wordmark logo={sushi} locale={locale} />}
              <span className="chip" lang={textLang('dSPOT', locale)}>
                dSPOT
              </span>
            </div>
            <ol className="vn-points">
              {VENUES_CALLOUTS.map((id) => (
                <li key={id}>
                  <span className="n" aria-hidden="true">
                    {String(VENUES_CALLOUTS.indexOf(id) + 1).padStart(2, '0')}
                  </span>
                  <div>
                    <p className="t" {...s(`caseStudy.callouts.${id}`)} />
                    {id === 'chains' && <p className="m" {...s('caseStudy.rollout', { chains })} />}
                  </div>
                </li>
              ))}
            </ol>
            <div className="ft">
              <Link className="btn btn-primary" href={route(VENUES_LINKS.contact)} lang={lang('caseStudy.cta')}>
                {t('caseStudy.cta')} <Icon name="arrow" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="section closing">
        <div className="glow" />
        <div className="rb-wrap">
          {/* Each statement kept whole, so the headline breaks between them, never inside one. */}
          <h2 lang={textLang(closing.join(' '), locale)}>
            {closing.map((phrase, i) => (
              <Fragment key={phrase}>
                {i > 0 && ' '}
                <span className="vn-phrase">{phrase}</span>
              </Fragment>
            ))}
          </h2>
          <div className="cta-row">
            {talk}
            <a className="btn btn-ghost x-link" href={SDK_DOCS_URL} {...EXTERNAL} {...s('hero.secondaryCta')} />
          </div>
        </div>
      </section>
    </div>
  )
}
