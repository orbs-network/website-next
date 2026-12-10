import Link from 'next/link'
import { getTranslations } from 'next-intl/server'
import type { ReactNode } from 'react'
import { formatStake } from '@/app/lib/network-stats/format'
import { docsUrl } from '@/app/lib/site'
import { localeHref } from '@/i18n/availability'
import type { Locale } from '@/i18n/locales'
import { richTags, textTags } from '@/i18n/rebuild/rich'
import { textLang } from '@/i18n/script'
import { Icon } from '../line-icons'
import { LiveStat } from '../live-stat'
import type { StringProps } from '../string-props'
import {
  EARLIER_AUDITS,
  GUARDIANS_FALLBACK,
  JUMP_SECTIONS,
  NETWORK_STATUS,
  SECURITY_DOCS,
  SECURITY_ROUTES,
  SOURCES,
  SPOT_AUDITS,
  STAKE_FALLBACK,
  type Report,
} from './security-model'
import './security.css'

const NS = 'security-and-audits'
const EXTERNAL = { target: '_blank', rel: 'noopener' } as const

/** The execution controls' terms, in the reference's order. */
const CONTROLS = ['price', 'slippage', 'expiry', 'funds'] as const

/**
 * The rebuilt Security and audits page (SPEC RB-14) for
 * `/security-and-audits/`, `/ko/security-and-audits/` and
 * `/jp/security-and-audits/`: one composition, all copy from the rebuild
 * catalog (`rb.security-and-audits`, plus `rb.common` for the shared words).
 *
 * A server component. The only client islands are the two live staking
 * figures (`LiveStat`), one of them inside the Network security copy; the
 * reference's `rv-b.js` has nothing to drive on this page.
 *
 * Layout is security.css, transcribed from the reference. It relies on this
 * element sitting directly in `<main>` and on the sections being its direct
 * children, as they are in the reference.
 */
export async function RebuildSecurity({ locale }: { locale: Locale }) {
  const t = await getTranslations({ locale, namespace: `rb.${NS}` })
  const common = await getTranslations({ locale, namespace: 'rb.common' })
  const text = (key: string) => t.markup(key, textTags(locale, NS, key))
  const rich = (key: string): ReactNode => t.rich(key, richTags(locale, NS, key))
  /** The language of one string, when it differs from the page's (#103). */
  const lang = (key: string) => textLang(text(key), locale)
  const s = (key: string): StringProps => ({ lang: lang(key), children: rich(key) })
  /** A name or address: not catalog copy, the same in every language. */
  const literal = (value: string): StringProps => ({ lang: textLang(value, locale), children: value })
  const commonS = (key: string): StringProps => {
    const value = common.markup(key, textTags(locale, 'common', key))
    return { lang: textLang(value, locale), children: value }
  }
  const route = (path: string) => localeHref(path, locale)
  /** An accessible name from the catalog, with its language. */
  const label = (key: string) => ({ 'aria-label': text(key), lang: lang(key) })

  /** One audit report: who wrote it, the report, the file, and "Read the report". */
  const report = (section: string, { id, href, who }: Report) => (
    <a key={id} className="x-link rvb-report" href={href} {...EXTERNAL}>
      <span className="who" {...(who ? literal(who) : s(`${section}.${id}.who`))} />
      <h3 {...s(`${section}.${id}.title`)} />
      <span className="meta" {...s(`${section}.${id}.file`)} />
      <span className="go" lang={lang('reports.read')}>
        {rich('reports.read')} <Icon name="arrow" />
      </span>
    </a>
  )

  return (
    <div className="rb rb-sec">
      <section className="rvb-plain">
        <div className="rb-wrap">
          <nav className="breadcrumb" {...label('hero.breadcrumbLabel')}>
            <Link href={route(SECURITY_ROUTES.home)} {...s('hero.breadcrumbHome')} />
            <span aria-hidden="true">/</span>
            <Link href={route(SECURITY_ROUTES.overview)} {...commonS('nav.network')} />
            <span aria-hidden="true">/</span>
            <span {...commonS('nav.securityAndAudits')} />
          </nav>
          <span className="eyebrow accent" {...s('hero.eyebrow')} />
          <h1 {...commonS('nav.securityAndAudits')} />
          <p className="lead" {...s('hero.lead')} />
          <p className="rvb-kicker" {...s('hero.scope')} />
          <nav className="rvb-jump" {...label('hero.jumpLabel')}>
            {JUMP_SECTIONS.map((id) => (
              <a key={id} href={`#${id}`} {...s(`${id}.title`)} />
            ))}
          </nav>
        </div>
      </section>

      <section className="rvb-sec">
        <div className="rb-wrap">
          <span className="eyebrow" {...s('controls.eyebrow')} />
          <div className="rvb-2col">
            <div>
              <h2 {...s('controls.title')} />
            </div>
            <div className="rvb-side">
              <p {...s('controls.body')} />
              <dl className="rvb-spec">
                {CONTROLS.map((id) => (
                  <div key={id}>
                    <dt {...s(`controls.${id}.term`)} />
                    <dd {...s(`controls.${id}.detail`)} />
                  </div>
                ))}
              </dl>
              <p className="rvb-note" {...s('controls.note')} />
            </div>
          </div>
        </div>
      </section>

      <section className="rvb-sec">
        <div className="rb-wrap">
          <span className="eyebrow" {...s('network.eyebrow')} />
          <div className="rvb-2col">
            <div>
              <h2 {...s('network.title')} />
            </div>
            <div className="rvb-side">
              <p {...s('network.body')} />
              <div className="rvb-facts">
                <div>
                  <span className="fig">
                    <LiveStat kind="total" locale={locale}>
                      {formatStake(STAKE_FALLBACK, locale)}
                    </LiveStat>
                  </span>
                  <span className="lbl" {...s('network.staked')} />
                </div>
                <div>
                  <span className="fig">
                    <LiveStat kind="committee" locale={locale}>
                      {GUARDIANS_FALLBACK}
                    </LiveStat>
                  </span>
                  <span className="lbl" {...s('network.guardians')} />
                </div>
              </div>
              <div className="rvb-links">
                <Link className="link-arrow" href={route(SECURITY_ROUTES.pos)} {...s('network.pos')} />
                <a className="x-link link-arrow" href={NETWORK_STATUS} {...EXTERNAL} {...s('network.status')} />
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="rvb-sec ip-anchor" id="spotAudits">
        <div className="rb-wrap">
          <span className="eyebrow" {...literal('[ dSPOT ]')} />
          <div className="rvb-2col">
            <div>
              <h2 {...s('spotAudits.title')} />
              <p className="rvb-desc" {...s('spotAudits.body')} />
            </div>
            <div className="rvb-reports">{SPOT_AUDITS.map((r) => report('spotAudits', r))}</div>
          </div>
        </div>
      </section>

      <section className="rvb-sec ip-anchor" id="earlierAudits">
        <div className="rb-wrap">
          <span className="eyebrow" {...s('earlierAudits.eyebrow')} />
          <div className="rvb-2col">
            <div>
              <h2 {...s('earlierAudits.title')} />
              <p className="rvb-desc" {...s('earlierAudits.body')} />
            </div>
            <div className="rvb-reports">{EARLIER_AUDITS.map((r) => report('earlierAudits', r))}</div>
          </div>
        </div>
      </section>

      <section className="rvb-sec ip-anchor" id="sources">
        <div className="rb-wrap">
          <span className="eyebrow" {...s('sources.eyebrow')} />
          <div className="rvb-2col">
            <div>
              <h2 {...s('sources.title')} />
            </div>
            <div className="rvb-reports">
              {SOURCES.map(({ id, href, who, meta }) => (
                <a key={id} className="rvb-report" href={href} {...EXTERNAL}>
                  <span className="who" {...(who ? literal(who) : s(`sources.${id}.who`))} />
                  <h3 {...s(`sources.${id}.title`)} />
                  <span className="dsc" {...s(`sources.${id}.body`)} />
                  <span className="meta" {...literal(meta)} />
                  <span className="go" {...literal('GitHub ↗')} />
                </a>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="rvb-sec q">
        <div className="rb-wrap rvb-quiet">
          <div>
            <h2 {...s('closing.title')} />
            <p {...s('closing.lead')} />
          </div>
          <div className="cta-row" style={{ margin: 0 }}>
            <Link className="btn btn-primary" href={route(SECURITY_ROUTES.contact)} lang={lang('closing.talk')}>
              {rich('closing.talk')} <Icon name="arrow" />
            </Link>
            <a className="x-link btn btn-ghost" href={docsUrl(SECURITY_DOCS)} {...EXTERNAL} {...s('closing.docs')} />
          </div>
        </div>
      </section>
    </div>
  )
}
