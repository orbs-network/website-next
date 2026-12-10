import Link from 'next/link'
import { getTranslations } from 'next-intl/server'
import { Fragment, type ReactNode } from 'react'
import { localeHref } from '@/i18n/availability'
import type { Locale } from '@/i18n/locales'
import { richTags, textTags } from '@/i18n/rebuild/rich'
import { textLang } from '@/i18n/script'
import { Icon } from '../line-icons'
import type { StringProps } from '../string-props'
import {
  GOVERNANCE_ROUTES,
  LEDGER,
  OIPS_REPO,
  REEL,
  SNAPSHOT_SPACE,
  STATUS_CLASS,
  type LedgerRow,
} from './governance-model'
import { OipReel, type ReelText } from './oip-reel'
import './governance.css'

const EXTERNAL = { target: '_blank', rel: 'noopener' } as const

/** The four steps from proposal to result, each with who it belongs to: a name, or catalog copy. */
const PATH: readonly { id: string; who: { literal: string } | { key: string } }[] = [
  { id: 'proposal', who: { literal: 'GitHub' } },
  { id: 'discussion', who: { key: 'how.discussion.who' } },
  { id: 'vote', who: { literal: 'Snapshot' } },
  { id: 'result', who: { literal: 'Orbs DAO' } },
]

/**
 * The rebuilt Governance page (SPEC RB-13) for `/governance/`,
 * `/ko/governance/` and `/jp/governance/`: one composition, all copy from the
 * rebuild catalog (`rb.governance`, plus `rb.common` for the shared words).
 * It replaces the `/governance-blog/` index, which now redirects here; the
 * ledger links every post that index listed.
 *
 * A server component. The one moving part is the proposal reel in the hero
 * (`OipReel`), a client island over server-rendered proposals.
 *
 * Layout is governance.css, transcribed from the reference. It relies on this
 * element sitting directly in `<main>` and on the sections being its direct
 * children, as they are in the reference.
 */
export async function RebuildGovernance({ locale }: { locale: Locale }) {
  const t = await getTranslations({ locale, namespace: 'rb.governance' })
  const common = await getTranslations({ locale, namespace: 'rb.common' })
  const text = (key: string) => t.markup(key, textTags(locale, 'governance', key))
  const rich = (key: string): ReactNode => t.rich(key, richTags(locale, 'governance', key))
  /** The language of one string, when it differs from the page's (#103). */
  const lang = (key: string) => textLang(text(key), locale)
  const s = (key: string): StringProps => ({ lang: lang(key), children: rich(key) })
  /** A plain catalog string for an attribute or a client island. */
  const plain = (key: string): ReelText => ({ text: text(key), lang: lang(key) })
  /** A name or figure: not catalog copy, the same in every language. */
  const literal = (value: string): StringProps => ({ lang: textLang(value, locale), children: value })
  const commonText = (key: string): ReelText => {
    const value = common.markup(key, textTags(locale, 'common', key))
    return { text: value, lang: textLang(value, locale) }
  }
  const commonS = (key: string): StringProps => {
    const { text: value, lang: l } = commonText(key)
    return { lang: l, children: value }
  }
  const route = (path: string) => localeHref(path, locale)

  const arrow = (
    <>
      {' '}
      <Icon name="arrow" />
    </>
  )

  const reelItems = REEL.map(({ n, status, date }) => (
    <Fragment key={n}>
      <div className="top">
        <span className="oipn" {...literal(`OIP-${n}`)} />
        <span className={`st ${STATUS_CLASS[status]}`} {...s(`status.${status}`)} />
        <span className="dt" {...s(`date.${date}`)} />
      </div>
      {/* OIP-3 is the process itself, so its title is the reel's own. */}
      <h3 {...s(n === 3 ? 'reel.title' : `reel.oip${n}.title`)} />
      <p {...s(`reel.oip${n}.body`)} />
    </Fragment>
  ))

  const ledgerRow = (row: LedgerRow) => {
    const body = (
      <>
        <span className="id" {...(row.id === undefined ? s('status.post') : literal(`OIP-${row.id}`))} />
        <span className="tt" {...s(`ledger.${row.key}`)} />
        <span className={`st ${STATUS_CLASS[row.status]}`} {...s(`status.${row.status}`)} />
        <span className="dt" {...s(`date.${row.date}`)} />
      </>
    )
    return row.post !== undefined ? (
      <Link key={row.key} href={route(`/${row.post}/`)}>
        {body}
      </Link>
    ) : (
      <a key={row.key} className="x-link" href={row.href} {...EXTERNAL}>
        {body}
      </a>
    )
  }

  return (
    <div className="rb rb-governance">
      <section className="hero band-dark dots rvc-gov-hero">
        <div className="rb-wrap hero-grid">
          <div>
            <nav className="breadcrumb" aria-label={text('hero.breadcrumbLabel')} lang={lang('hero.breadcrumbLabel')}>
              <Link href={route(GOVERNANCE_ROUTES.home)} {...s('hero.breadcrumbHome')} />
              <span aria-hidden="true">/</span>
              <Link href={route(GOVERNANCE_ROUTES.overview)} {...commonS('nav.network')} />
              <span aria-hidden="true">/</span>
              <span {...commonS('nav.governance')} />
            </nav>
            <span className="eyebrow pink" {...s('hero.eyebrow')} />
            <h1 {...s('hero.title')} />
            <p className="lead" {...s('hero.lead')} />
            <div className="cta-row">
              <a className="x-link btn btn-primary" href={SNAPSHOT_SPACE} {...EXTERNAL} lang={lang('hero.vote')}>
                {rich('hero.vote')}
                {arrow}
              </a>
              <a className="x-link link-quiet" href={OIPS_REPO} {...EXTERNAL} {...s('hero.github')} />
            </div>
          </div>
          <div>
            <OipReel
              label={plain('reel.label')}
              heading={<span {...s('reel.title')} />}
              items={reelItems}
              choose={plain('reel.choose')}
              show={REEL.map(({ n }) => plain(`reel.show${n}`))}
              previous={{ label: plain('reel.previousLabel'), text: plain('reel.previous') }}
              next={{ label: plain('reel.nextLabel'), text: plain('reel.next') }}
              pause={plain('reel.pause')}
              play={commonText('script.play')}
              pausedPrefix={commonText('css.pausedPrefix')}
              foot={
                <>
                  <span {...s('reel.votingPower')} />
                  <a className="x-link" href={SNAPSHOT_SPACE} {...EXTERNAL} {...literal('orbs-network.eth')} />
                </>
              }
            />
          </div>
        </div>
      </section>

      <section className="section rvc-gov-how">
        <div className="rb-wrap">
          <div className="rvc-gov-head">
            <div>
              <span className="eyebrow accent" {...s('how.eyebrow')} />
              <h2 {...s('how.title')} />
            </div>
            <p className="lead" {...s('how.lead')} />
          </div>
          <ol className="rvc-path">
            {PATH.map((step, i) => (
              <li key={step.id}>
                <span className="dot">{i + 1}</span>
                <span className="who" {...('literal' in step.who ? literal(step.who.literal) : s(step.who.key))} />
                <h3 {...s(`how.${step.id}.title`)} />
                <p {...s(`how.${step.id}.body`)} />
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="section line-top rvc-gov-ledger">
        <div className="rb-wrap">
          <div className="split-head">
            <div className="section-head">
              <span className="eyebrow" {...s('ledger.eyebrow')} />
              <h2 {...s('ledger.title')} />
            </div>
            <a className="x-link link-arrow" href={OIPS_REPO} {...EXTERNAL} {...s('ledger.github')} />
          </div>
          <div className="rvc-ledger">
            {LEDGER.map(({ year, rows }) => (
              <div key={year} className="yr">
                <div className="y">
                  <span>{year}</span>
                </div>
                <div className="rows">{rows.map(ledgerRow)}</div>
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
            <Link className="btn btn-primary" href={route(GOVERNANCE_ROUTES.pos)} lang={lang('closing.staking')}>
              {rich('closing.staking')}
              {arrow}
            </Link>
            <a className="x-link btn btn-ghost" href={SNAPSHOT_SPACE} {...EXTERNAL} {...s('closing.snapshot')} />
          </div>
        </div>
      </section>
    </div>
  )
}
