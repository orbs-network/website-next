import Link from 'next/link'
import { getTranslations } from 'next-intl/server'
import type { CSSProperties, ReactNode } from 'react'
import { formatStake } from '@/app/lib/network-stats/format'
import { docsUrl } from '@/app/lib/site'
import { localeHref } from '@/i18n/availability'
import type { Locale } from '@/i18n/locales'
import { richTags, textTags } from '@/i18n/rebuild/rich'
import { textLang } from '@/i18n/script'
import { Icon, type IconName } from '../line-icons'
import { LiveStat } from '../live-stat'
import type { StringProps } from '../string-props'
import {
  GUARDIAN_PORTAL,
  GUARDIANS_FALLBACK,
  POS_CONTRACTS,
  POS_DOCS,
  POS_ROUTES,
  STAKE_FALLBACK,
  STAKING_APP,
} from './pos-model'
import { RingDrawing } from './ring-drawing'
import { RingPulse } from './ring-pulse'
import './pos.css'

const EXTERNAL = { target: '_blank', rel: 'noopener' } as const

/** The two roles, each with its panel's lists: what they do, then what they earn. */
const ROLES = [
  { id: 'guardians', href: GUARDIAN_PORTAL, cta: 'cta.guardian', primary: false, does: 4, earns: 3 },
  { id: 'delegators', href: STAKING_APP, cta: 'cta.stake', primary: true, does: 4, earns: 2 },
] as const

/** The timeline, oldest first: its version label (a name, not copy) and catalog key. */
const HISTORY = [
  { label: 'V1', id: 'v1' },
  { label: 'V2', id: 'v2' },
  { label: 'V2.5', id: 'v25' },
  { label: 'V3', id: 'v3' },
] as const

/**
 * The staking tools. Each one's kicker names who it is for, in the words the
 * Rewards section already uses, and `url` is the address it shows (a name).
 */
const TOOLS: readonly { id: string; kicker: string; icon: IconName; href: string; url: string }[] = [
  { id: 'app', kicker: 'rewards.delegators', icon: 'coins', href: STAKING_APP, url: 'staking.orbs.network' },
  { id: 'portal', kicker: 'rewards.guardians', icon: 'shield', href: GUARDIAN_PORTAL, url: 'guardians.orbs.network' },
  {
    id: 'contracts',
    kicker: 'tools.contracts.kicker',
    icon: 'code',
    href: POS_CONTRACTS,
    url: 'orbs-ethereum-contracts-v2',
  },
]

/**
 * The rebuilt Proof of Stake page (SPEC RB-12) for `/pos/`, `/ko/pos/` and
 * `/jp/pos/`: one composition, all copy from the rebuild catalog (`rb.pos`,
 * plus `rb.common` for the shared words).
 *
 * A server component. The moving parts are client islands over
 * server-rendered markup: the committee ring's Guardians (`RingPulse`), the
 * turning L3 sphere inside it (`PosOrb`) and the two live staking figures
 * (`LiveStat`).
 *
 * Layout is pos.css, transcribed from the reference. It relies on this element
 * sitting directly in `<main>` and on the sections being its direct children,
 * as they are in the reference.
 */
export async function RebuildPos({ locale }: { locale: Locale }) {
  const t = await getTranslations({ locale, namespace: 'rb.pos' })
  const common = await getTranslations({ locale, namespace: 'rb.common' })
  const text = (key: string) => t.markup(key, textTags(locale, 'pos', key))
  const rich = (key: string): ReactNode => t.rich(key, richTags(locale, 'pos', key))
  /** The language of one string, when it differs from the page's (#103). */
  const lang = (key: string) => textLang(text(key), locale)
  const s = (key: string): StringProps => ({ lang: lang(key), children: rich(key) })
  /** A name or figure: not catalog copy, the same in every language. */
  const literal = (value: string): StringProps => ({ lang: textLang(value, locale), children: value })
  const commonS = (key: string): StringProps => {
    const value = common.markup(key, textTags(locale, 'common', key))
    return { lang: textLang(value, locale), children: value }
  }
  const route = (path: string) => localeHref(path, locale)
  /** An accessible name from the catalog, with its language. */
  const label = (key: string) => ({ 'aria-label': text(key), lang: lang(key) })

  /** A call to action that leaves the site, with the arrow where the reference has one. */
  const out = (href: string, key: string, className: string, arrow = true) => (
    <a className={`x-link ${className}`} href={href} {...EXTERNAL} lang={lang(key)}>
      {rich(key)}
      {arrow && (
        <>
          {' '}
          <Icon name="arrow" />
        </>
      )}
    </a>
  )

  return (
    <div className="rb rb-pos">
      <section className="hero dots ip-hero wide">
        <div className="rb-wrap hero-grid">
          <div>
            <nav className="breadcrumb" {...label('hero.breadcrumbLabel')}>
              <Link href={route(POS_ROUTES.home)} {...s('hero.breadcrumbHome')} />
              <span aria-hidden="true">/</span>
              <Link href={route(POS_ROUTES.overview)} {...commonS('nav.network')} />
              <span aria-hidden="true">/</span>
              <span {...commonS('nav.proofOfStake')} />
            </nav>
            <span className="eyebrow accent" {...s('hero.eyebrow')} />
            <h1 {...commonS('nav.proofOfStake')} />
            <p className="lead" {...s('hero.lead')} />
            <div className="cta-row">
              {out(STAKING_APP, 'cta.stake', 'btn btn-primary')}
              {out(GUARDIAN_PORTAL, 'cta.guardian', 'link-quiet', false)}
            </div>
          </div>
          <div>
            <div className="ip-win">
              <div className="ip-bar">
                <i />
                <i />
                <i />
                <span className="t" {...s('committee.title')} />
                <span className="st" {...s('committee.live')} />
              </div>
              <RingPulse label={text('committee.label')} lang={lang('committee.label')}>
                <RingDrawing />
              </RingPulse>
              <div className="ip-stats" style={{ '--n': 2 } as CSSProperties}>
                <div>
                  <span className="fig">
                    <LiveStat kind="total" locale={locale}>
                      {formatStake(STAKE_FALLBACK, locale)}
                    </LiveStat>
                  </span>
                  <div className="lbl" {...s('committee.staked')} />
                </div>
                <div>
                  <span className="fig">
                    <LiveStat kind="committee" locale={locale}>
                      {GUARDIANS_FALLBACK}
                    </LiveStat>
                  </span>
                  <div className="lbl" {...s('committee.guardians')} />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="section tight" style={{ paddingTop: 0 }}>
        <div className="rb-wrap">
          <div className="ip-stats">
            <div>
              <span className="fig" {...s('facts.chains')} />
              <div className="lbl" {...s('facts.chainsLabel')} />
            </div>
            <div>
              <span className="fig" {...s('facts.cooldown')} />
              <div className="lbl" {...s('facts.cooldownLabel')} />
            </div>
            <div>
              <span className="fig">6.66%</span>
              <div className="lbl" {...s('facts.rewardLabel')} />
            </div>
            <div>
              <span className="fig">2019</span>
              <div className="lbl" {...s('facts.mainnetLabel')} />
            </div>
          </div>
        </div>
      </section>

      <section className="section line-top">
        <div className="rb-wrap">
          <div className="section-head">
            <span className="eyebrow accent" {...s('roles.eyebrow')} />
            <h2 {...s('roles.title')} />
            <p className="lead" {...s('roles.lead')} />
          </div>
          <div className="ip-panels ip-sync">
            {ROLES.map((r) => (
              <div key={r.id} className="ip-panel accent">
                <span className="eyebrow" {...s(`roles.${r.id}.eyebrow`)} />
                <h3 {...s(`roles.${r.id}.title`)} />
                <p {...s(`roles.${r.id}.body`)} />
                <div className="foot">
                  {out(r.href, r.cta, `btn ${r.primary ? 'btn-primary' : 'btn-ghost'} btn-sm`)}
                </div>
                <details className="r7-role">
                  <summary {...s('roles.details')} />
                  <h5 {...s(`roles.${r.id}.doTitle`)} />
                  <ul className="ip-list">
                    {Array.from({ length: r.does }, (_, i) => (
                      <li key={i} {...s(`roles.${r.id}.do${i + 1}`)} />
                    ))}
                  </ul>
                  <h5 {...s(`roles.${r.id}.earnTitle`)} />
                  <ul className="ip-list plain">
                    {Array.from({ length: r.earns }, (_, i) => (
                      <li key={i} {...s(`roles.${r.id}.earn${i + 1}`)} />
                    ))}
                  </ul>
                </details>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section band-dark">
        <div className="rb-wrap two-col" style={{ alignItems: 'start' }}>
          <div>
            <span className="eyebrow pink" {...s('rewards.eyebrow')} />
            <h2 {...s('rewards.title')} />
            <p className="lead" style={{ marginTop: '20px' }} {...s('rewards.lead')} />
          </div>
          <div>
            <div className="rvc-split" role="img" {...label('rewards.label')}>
              <div className="pool">
                <span className="big">10%</span>
                <span className="txt" {...s('rewards.pool')} />
              </div>
              <div className="brace" aria-hidden="true" />
              <div className="bar" aria-hidden="true">
                <i className="g" />
                <i className="d" />
              </div>
              <div className="legend">
                <div className="g">
                  <span className="frac">1/3</span>
                  <b {...s('rewards.guardians')} />
                  <span {...s('rewards.guardiansShare')} />
                </div>
                <div className="d">
                  <span className="frac">2/3</span>
                  <b {...s('rewards.delegators')} />
                  <span {...s('rewards.delegatorsShare')} />
                </div>
              </div>
              <p className="note" {...s('rewards.note')} />
            </div>
            <ul className="ip-list" style={{ marginTop: '28px' }}>
              {[1, 2, 3].map((n) => (
                <li key={n} {...s(`rewards.point${n}`)} />
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="rb-wrap">
          <div className="section-head">
            <span className="eyebrow accent" {...s('how.eyebrow')} />
            <h2 {...s('how.title')} />
          </div>
          <ol className="rvc-how">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <li key={n}>
                <span className="n">{String(n).padStart(2, '0')}</span>
                <h3 {...s(`how.step${n}.title`)} />
                <p {...s(`how.step${n}.body`)} />
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="section line-top">
        <div className="rb-wrap two-col" style={{ alignItems: 'start' }}>
          <div>
            <span className="eyebrow" {...s('history.eyebrow')} />
            <h2 {...s('history.title')} />
            <div className="net-links" style={{ marginTop: '28px' }}>
              <Link className="link-arrow" href={route(POS_ROUTES.polygonStaking)} {...s('history.v3Link')} />
              <Link className="link-arrow" href={route(POS_ROUTES.v25)} {...s('history.v25Link')} />
              <a className="x-link link-arrow" href={docsUrl(POS_DOCS)} {...EXTERNAL} {...s('history.docsLink')} />
            </div>
          </div>
          <ol className="ip-tl">
            {HISTORY.map((h) => (
              <li key={h.id}>
                <span className="y" {...literal(h.label)} />
                <h4 {...s(`history.${h.id}.title`)} />
                <p {...s(`history.${h.id}.body`)} />
              </li>
            ))}
            <li className="now">
              <span className="y" {...s('history.dao.label')} />
              <h4 {...s('history.dao.title')} />
              <p {...s('history.dao.body')} />
            </li>
          </ol>
        </div>
      </section>

      <section className="section band-dark">
        <div className="rb-wrap">
          <div className="section-head">
            <span className="eyebrow pink" {...s('tools.eyebrow')} />
            <h2 {...s('tools.title')} />
          </div>
          <div className="ip-links">
            {TOOLS.map((tool) => (
              <a key={tool.id} href={tool.href} {...EXTERNAL}>
                <span className="k" lang={lang(tool.kicker)}>
                  <Icon name={tool.icon} /> {rich(tool.kicker)}
                </span>
                <h3 {...s(`tools.${tool.id}.title`)} />
                <p {...s(`tools.${tool.id}.body`)} />
                <span className="u" {...literal(tool.url)} />
                <span className="go" aria-hidden="true">
                  ↗
                </span>
              </a>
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
            {out(STAKING_APP, 'cta.stake', 'btn btn-primary')}
            {out(GUARDIAN_PORTAL, 'cta.guardian', 'btn btn-ghost', false)}
          </div>
        </div>
      </section>
    </div>
  )
}
