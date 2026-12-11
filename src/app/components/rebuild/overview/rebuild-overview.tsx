import Link from 'next/link'
import { getTranslations } from 'next-intl/server'
import type { CSSProperties, ReactNode } from 'react'
import { formatStake } from '@/app/lib/network-stats/format'
import { docsUrl } from '@/app/lib/site'
import { localeHref } from '@/i18n/availability'
import type { Locale } from '@/i18n/locales'
import { richTags, textTags } from '@/i18n/rebuild/rich'
import { textLang } from '@/i18n/script'
import { ExecutionMark, Icon, PerpsMark, SpotMark, type IconName } from '../line-icons'
import { LiveStat } from '../live-stat'
import type { StringProps } from '../string-props'
import { GuardianDots } from './guardian-dots'
import {
  GUARDIANS_FALLBACK,
  NETWORK_STATUS,
  OVERVIEW_CHAINS,
  OVERVIEW_DOCS_START,
  OVERVIEW_ROUTES,
  STAKE_BARS,
  STAKE_FALLBACK,
} from './overview-model'
import './overview.css'

const EXTERNAL = { target: '_blank', rel: 'noopener' } as const

/** The map's top tier: who builds on Orbs, each with its line icon. */
const APPS: readonly { id: string; icon: IconName }[] = [
  { id: 'venues', icon: 'dex' },
  { id: 'wallets', icon: 'wallet' },
  { id: 'institutions', icon: 'bank' },
  { id: 'agents', icon: 'agent' },
]

/** The three products, in the map and in the rail, with their names (not copy) and marks. */
const PRODUCTS = [
  { id: 'dperps', name: 'dPERPS', mark: <PerpsMark /> },
  { id: 'dspot', name: 'dSPOT', mark: <SpotMark className="pmark pm-dspot" /> },
  { id: 'executionServices', name: 'Execution Services', mark: <ExecutionMark /> },
] as const

/** The wires between the map's tiers: six falling dots each, drawn by the CSS. */
const WIRE = (
  <div className="wire" aria-hidden="true">
    {Array.from({ length: 6 }, (_, i) => (
      <i key={i} />
    ))}
  </div>
)

/**
 * The rebuilt Network overview page (SPEC RB-11) for `/overview/`,
 * `/ko/overview/` and `/jp/overview/`: one composition, all copy from the
 * rebuild catalog (`rb.overview`, plus `rb.common` for the shared words).
 *
 * A server component. The moving parts are client islands over
 * server-rendered markup: the Guardians strip's blinking dots
 * (`GuardianDots`) and the two live staking figures (`LiveStat`). The map's
 * falling dots and the trigger's ping are the CSS's.
 *
 * Layout is overview.css, transcribed from the reference. It relies on this
 * element sitting directly in `<main>` and on the sections being its direct
 * children, as they are in the reference.
 */
export async function RebuildOverview({ locale }: { locale: Locale }) {
  const t = await getTranslations({ locale, namespace: 'rb.overview' })
  const common = await getTranslations({ locale, namespace: 'rb.common' })
  const text = (key: string) => t.markup(key, textTags(locale, 'overview', key))
  const rich = (key: string): ReactNode => t.rich(key, richTags(locale, 'overview', key))
  /** The language of one string, when it differs from the page's (#103). */
  const lang = (key: string) => textLang(text(key), locale)
  const s = (key: string): StringProps => ({ lang: lang(key), children: rich(key) })
  /** A name or figure: not catalog copy, the same in every language. */
  const literal = (value: string): StringProps => ({ lang: textLang(value, locale), children: value })
  /** A plain string from the shared catalog, and its language. */
  const commonText = (key: string) => {
    const value = common.markup(key, textTags(locale, 'common', key))
    return { text: value, lang: textLang(value, locale) }
  }
  const commonS = (key: string): StringProps => {
    const { text: value, lang: l } = commonText(key)
    return { lang: l, children: value }
  }
  const route = (path: string) => localeHref(path, locale)
  /** An accessible name from the catalog, with its language. */
  const label = (key: string) => ({ 'aria-label': text(key), lang: lang(key) })

  const start = commonText('footer.startBuilding')
  /** A tier's title and line, beside it. */
  const tierLabel = (title: StringProps & { id?: string }, body: string, extra?: ReactNode) => (
    <div className="tl">
      <b {...title} />
      <span {...s(body)} />
      {extra}
    </div>
  )

  return (
    <div className="rb rb-overview">
      <section className="hero rvc-ov-hero">
        <div className="rb-wrap">
          <div className="rvc-ov-intro">
            <div>
              <nav className="breadcrumb" aria-label={text('hero.breadcrumbLabel')} lang={lang('hero.breadcrumbLabel')}>
                <Link href={route(OVERVIEW_ROUTES.home)} {...s('hero.breadcrumbHome')} />
                <span aria-hidden="true">/</span>
                <span {...s('hero.breadcrumbCurrent')} />
              </nav>
              <span className="eyebrow accent" {...s('hero.eyebrow')} />
              <h1 {...s('hero.title')} />
            </div>
            <div>
              <p className="lead" {...s('hero.lead')} />
              <div className="cta-row">
                <a className="btn btn-primary" href="#products" lang={lang('hero.explore')}>
                  {rich('hero.explore')} <Icon name="arrow" />
                </a>
                <Link className="link-quiet" href={route(OVERVIEW_ROUTES.pos)} {...s('hero.staking')} />
              </div>
            </div>
          </div>

          <div className="rvc-map" role="group" {...label('map.label')}>
            <div className="tier t-apps">
              {tierLabel(s('map.apps.title'), 'map.apps.body')}
              <div className="row">
                {APPS.map((a) => (
                  <span key={a.id} className="nd" lang={lang(`map.apps.${a.id}`)}>
                    <Icon name={a.icon} />
                    {rich(`map.apps.${a.id}`)}
                  </span>
                ))}
              </div>
            </div>
            {WIRE}
            <div className="tier t-l3">
              {tierLabel(literal('Orbs L3'), 'map.l3.body', <em {...s('map.l3.since')} />)}
              <div className="core">
                <div className="prods">
                  {PRODUCTS.map((p) => (
                    <Link key={p.id} href={route(OVERVIEW_ROUTES[p.id])}>
                      {p.mark}
                      <b {...literal(p.name)} />
                    </Link>
                  ))}
                </div>
                <div className="guard">
                  <span className="gl" {...s('map.l3.guardians')} />
                  <GuardianDots />
                </div>
              </div>
            </div>
            {WIRE}
            <div className="tier t-chains">
              {tierLabel({ ...s('map.chains.title'), id: 'ovChainsTitle' }, 'map.chains.body')}
              {/*
                Focusable and named: in Japanese the chips outgrow the row, which
                then scrolls sideways, and a scroll area nothing inside can take
                focus is out of reach from the keyboard (axe
                scrollable-region-focusable).
              */}
              <div className="row chains" tabIndex={0} role="region" aria-labelledby="ovChainsTitle">
                {OVERVIEW_CHAINS.map((c) => (
                  <span key={c.name} className="ch" lang={textLang(c.name, locale)}>
                    {/* eslint-disable-next-line @next/next/no-img-element -- a 16px mark, as the reference serves it */}
                    <img className="ci mono" src={c.src} alt="" loading="lazy" />
                    {c.name}
                  </span>
                ))}
                <span className="ch more" {...s('map.chains.more')} />
              </div>
              <p className="tn" {...s('map.chains.note')} />
            </div>
          </div>
        </div>
      </section>

      <section className="section line-top rvc-lens">
        <div className="rb-wrap">
          <div className="rvc-lens-row">
            <div className="txt">
              <span className="rvc-idx">01</span>
              <span className="eyebrow" {...s('execution.eyebrow')} />
              <h2 {...s('execution.title')} />
              <p {...s('execution.body')} />
            </div>
            <figure className="viz rvc-exec" {...label('execution.label')}>
              <svg viewBox="0 0 520 260" aria-hidden="true">
                <path className="grid" d="M0 65H520M0 130H520M0 195H520" />
                <path className="trg" d="M0 92H520" />
                <text className="tg" x="10" y="84" {...s('execution.trigger')} />
                <path
                  className="px"
                  d="M0 210 C40 200 60 178 92 186 S150 214 182 170 S236 150 262 158 S312 128 336 112 S372 84 392 92"
                />
                <path className="px2" d="M392 92 C412 100 430 70 456 64 S500 60 520 52" />
                <circle className="hit" cx="392" cy="92" r="7" />
                <circle className="ring" cx="392" cy="92" r="7" />
              </svg>
              <figcaption className="steps3">
                {(['monitoring', 'conditional', 'coordinated'] as const).map((k, i) => (
                  <span key={k} lang={lang(`execution.${k}`)}>
                    <i>{i + 1}</i>
                    {rich(`execution.${k}`)}
                  </span>
                ))}
              </figcaption>
            </figure>
          </div>
          <div className="rvc-lens-row flip">
            <div className="txt">
              <span className="rvc-idx">02</span>
              <span className="eyebrow" {...s('security.eyebrow')} />
              <h2 {...s('security.title')} />
              <p {...s('security.body')} />
              <div className="links">
                <Link className="link-arrow" href={route(OVERVIEW_ROUTES.pos)} {...commonS('nav.proofOfStake')} />
                <Link
                  className="link-arrow"
                  href={route(OVERVIEW_ROUTES.security)}
                  {...commonS('nav.securityAndAudits')}
                />
              </div>
            </div>
            <figure className="viz rvc-stake" {...label('security.label')}>
              <div className="bars">
                {STAKE_BARS.map((h, i) => (
                  <i key={i} style={{ '--h': `${h}%` } as CSSProperties} />
                ))}
              </div>
              <div className="axis">
                <span {...s('security.guardians')} />
                <span {...s('security.stake')} />
              </div>
              <div className="none">
                <span lang={lang('security.noSingleOperator')}>
                  <Icon name="shield" />
                  {rich('security.noSingleOperator')}
                </span>
              </div>
            </figure>
          </div>
        </div>
      </section>

      <section className="section line-top ip-anchor" id="products">
        <div className="rb-wrap">
          <div className="section-head r13-c">
            <span className="eyebrow accent" {...s('products.eyebrow')} />
            <h2 {...s('products.title')} />
          </div>
          <div className="rvc-rail">
            {PRODUCTS.map((p, i) => (
              <Link key={p.id} href={route(OVERVIEW_ROUTES[p.id])}>
                <span className="no">{String(i + 1).padStart(2, '0')}</span>
                <span className="nm" {...literal(p.name)} />
                <span className="ds" {...s(`products.${p.id}.body`)} />
                <span className="go" {...s(`products.${p.id}.go`)} />
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="section band-dark">
        <div className="rb-wrap">
          <div className="section-head r13-c">
            <span className="eyebrow pink" {...s('record.eyebrow')} />
            <h2 {...s('record.title')} />
          </div>
          <ol className="rvc-run">
            <li>
              <span className="fig">2017</span>
              <span className="lbl" {...s('record.project')} />
            </li>
            <li>
              <span className="fig">2019</span>
              <span className="lbl" {...s('record.mainnet')} />
            </li>
            <li className="now">
              <span className="tag" {...s('record.today')} />
              <div className="pair">
                <div>
                  <span className="fig">
                    <LiveStat kind="total" locale={locale}>
                      {formatStake(STAKE_FALLBACK, locale)}
                    </LiveStat>
                  </span>
                  <span className="lbl" {...s('record.staked')} />
                </div>
                <div>
                  <span className="fig">
                    <LiveStat kind="committee" locale={locale}>
                      {GUARDIANS_FALLBACK}
                    </LiveStat>
                  </span>
                  <span className="lbl" {...s('record.guardians')} />
                </div>
              </div>
            </li>
          </ol>
          {/* The reference also pins these links to peri-300 inline, which fails contrast on the light band;
              the CSS gives them peri-300 in dark mode only. */}
          <div className="net-links" style={{ marginTop: '34px' }}>
            <a className="x-link link-arrow" href={NETWORK_STATUS} {...EXTERNAL} {...s('record.status')} />
            <Link className="link-arrow" href={route(OVERVIEW_ROUTES.governance)} {...commonS('nav.governance')} />
          </div>
        </div>
      </section>

      <section className="section closing">
        <div className="glow" />
        <div className="rb-wrap">
          <h2 {...s('closing.title')} />
          <p className="lead" {...s('closing.lead')} />
          <div className="cta-row">
            <a className="x-link btn btn-primary" href={docsUrl(OVERVIEW_DOCS_START)} {...EXTERNAL} lang={start.lang}>
              {start.text} <Icon name="arrow" />
            </a>
            <Link className="btn btn-ghost" href={route(OVERVIEW_ROUTES.contact)} {...s('closing.talk')} />
          </div>
        </div>
      </section>
    </div>
  )
}
