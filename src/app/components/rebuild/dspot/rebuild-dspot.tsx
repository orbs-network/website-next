import Link from 'next/link'
import { getTranslations } from 'next-intl/server'
import type { ReactNode } from 'react'
import { docsUrl } from '@/app/lib/site'
import { localeHref } from '@/i18n/availability'
import type { Locale } from '@/i18n/locales'
import { richTags, textTags } from '@/i18n/rebuild/rich'
import { textLang } from '@/i18n/script'
import { RebuildFaq } from '../faq'
import { Icon, SpotMark, type IconName } from '../line-icons'
import type { StringProps } from '../string-props'
import { SwipeRow } from '../swipe-row'
import { WrapNote } from '../wrap-note'
import {
  CustodyChart,
  HeroArt,
  LimitChart,
  PricingChart,
  SettlementChart,
  SltpChart,
  SwapRoutes,
  TwapSlices,
} from './dspot-illustrations'
import {
  COMPETITORS,
  DSPOT_DOCS,
  DSPOT_ROUTES,
  FULL_ROWS,
  KEY_ROWS,
  LEGEND,
  LIVE_DEMO_URL,
  MARKS,
  MARQUEE,
  type CompareRow,
  type Label,
} from './dspot-model'
import { DspotSphere } from './dspot-sphere'
import { SignWalk } from './sign-walk'
import './dspot.css'

const EXTERNAL = { target: '_blank', rel: 'noopener' } as const

const BUILDERS: { icon: IconName; title: string; body: string }[] = [
  { icon: 'gas', title: 'builders.noGas', body: 'builders.noGasBody' },
  { icon: 'wallet', title: 'builders.wallets', body: 'builders.walletsBody' },
  // The heading is the comparison's "Cancel onchain" row string.
  { icon: 'cancel', title: 'compare.rows.cancelOnchain', body: 'builders.cancelBody' },
  { icon: 'bolt', title: 'builders.noKeepers', body: 'builders.noKeepersBody' },
  { icon: 'code', title: 'builders.react', body: 'builders.reactBody' },
  { icon: 'globe', title: 'builders.http', body: 'builders.httpBody' },
  { icon: 'key', title: 'builders.external', body: 'builders.externalBody' },
  { icon: 'check', title: 'builders.audited', body: 'builders.auditedBody' },
]

const GUIDES = [
  { id: 'react', docs: DSPOT_DOCS.quickstart },
  { id: 'wallets', docs: DSPOT_DOCS.sltpWallet },
  { id: 'typescript', docs: DSPOT_DOCS.twapRecurring },
  { id: 'agents', docs: DSPOT_DOCS.aiAgent },
] as const

const STEPS = ['signs', 'executes', 'checks'] as const

const FAQ = ['liquidityHub', 'wallet', 'minimum', 'trigger', 'apiKey'] as const

/**
 * The rebuilt dSPOT page (SPEC RB-07) for `/dspot/`, `/ko/dspot/` and
 * `/jp/dspot/`: one composition, all copy from the rebuild catalog (`rb.dspot`,
 * plus `rb.common` for the shared words).
 *
 * A server component. The moving parts are client islands: the hero's layers
 * and the Swap Aggregator's routes (`CycleSvg`), the signing steps
 * (`SignWalk`), the sphere (`DspotSphere`), the swipe cues under the guides
 * and tables (`SwipeRow`) and the hero note that stacks when it wraps
 * (`WrapNote`).
 *
 * Layout is dspot.css, transcribed from the reference. It relies on this
 * element sitting directly in `<main>` and on the sections being its direct
 * children, as they are in the reference.
 */
export async function RebuildDspot({ locale }: { locale: Locale }) {
  const t = await getTranslations({ locale, namespace: 'rb.dspot' })
  const common = await getTranslations({ locale, namespace: 'rb.common' })
  const text = (key: string) => t.markup(key, textTags(locale, 'dspot', key))
  const rich = (key: string): ReactNode => t.rich(key, richTags(locale, 'dspot', key))
  /** The language of one string, when it differs from the page's (#103). */
  const lang = (key: string) => textLang(text(key), locale)
  const s = (key: string): StringProps => ({ lang: lang(key), children: rich(key) })
  /** A product name or ticker: not catalog copy, the same in every language. */
  const literal = (value: string): StringProps => ({ lang: textLang(value, locale), children: value })
  const label = (l: Label): StringProps => ('key' in l ? s(l.key) : literal(l.literal))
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

  const swipe = commonText('script.swipe')
  const swipeToCompare = commonText('script.swipeToCompare')
  const start = commonText('footer.startBuilding')

  /** "Start building": the limit-order quickstart in the docs, in a new tab. */
  const startBuilding = () => (
    <a className="x-link btn btn-primary" href={docsUrl(DSPOT_DOCS.quickstart)} {...EXTERNAL} lang={start.lang}>
      {start.text} <Arrow />
    </a>
  )

  const mark = (m: keyof typeof MARKS) => {
    const name = text(MARKS[m].label)
    return (
      <span className={`cm cm-${m}`} role="img" aria-label={name} lang={textLang(name, locale)}>
        {MARKS[m].glyph}
      </span>
    )
  }

  const table = (rows: readonly CompareRow[]) => (
    <table className="compare cm-table">
      <thead>
        <tr>
          <th>
            <span className="sr-only" {...s('compare.feature')} />
          </th>
          <th className="us" scope="col" {...literal('Orbs dSPOT')} />
          {COMPETITORS.map((c) => (
            <th key={c} scope="col" {...s(c)} />
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr key={row.id}>
            <th scope="row" {...label(row.feature)} />
            {row.cells.map((cell, i) => (
              <td key={i} className={i === 0 ? 'us cm-cell' : 'cm-cell'}>
                {mark(cell.mark)}
                {cell.note ? <small className="cm-q" {...label(cell.note)} /> : null}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  )

  const unconfirmed = text('compare.mark.unconfirmed')
  const legendKey = { y: 'supported', p: 'partial', n: 'notSupported', na: 'notApplicable' } as const

  return (
    <div className="rb rb-dspot">
      <section className="hero rvb-hero">
        <div className="rb-wrap rvb-hero-grid">
          <div className="rvb-hero-copy">
            <nav className="breadcrumb" aria-label={text('hero.breadcrumbLabel')} lang={lang('hero.breadcrumbLabel')}>
              <Link href={route(DSPOT_ROUTES.home)} {...s('hero.breadcrumbHome')} />
              <span aria-hidden="true">/</span>
              <span {...commonS('nav.products')} />
              <span aria-hidden="true">/</span>
              <span {...literal('dSPOT')} />
            </nav>
            <span className="eyebrow accent pm-label" lang={textLang('dSPOT', locale)}>
              [<SpotMark />
              dSPOT ]
            </span>
            <h1 {...s('hero.title')} />
            <p className="lead" {...s('hero.lead')} />
            <div className="cta-row">
              {startBuilding()}
              <a className="btn btn-ghost" href="#modules" {...s('hero.discover')} />
            </div>
            <WrapNote className="sub-note">
              <a className="x-link link-quiet" href={LIVE_DEMO_URL} {...s('hero.liveDemo')} />
              <span aria-hidden="true">/</span>
              <span {...s('hero.runningPerps')} />
            </WrapNote>
          </div>
          <div className="rvb-hero-art" aria-hidden="true">
            <HeroArt />
          </div>
        </div>
      </section>

      <section className="rvb-sec ip-anchor" id="modules">
        <div className="rb-wrap">
          <span className="eyebrow" {...s('modules.eyebrow')} />
          <div className="section-head">
            <h2 {...s('modules.title')} />
            <p className="lead" {...s('modules.lead')} />
          </div>
          <div className="rvb-mods">
            <a className="x-link rvb-mod" href={docsUrl(DSPOT_DOCS.twap)} {...EXTERNAL}>
              <div className="rvb-ill">
                <TwapSlices slices={[1, 2, 3, 4].map((n) => s(`modules.twap.slice${n}`))} />
              </div>
              <span className="rvb-k" {...s('modules.twap.kicker')} />
              <h3 {...literal('dTWAP')} />
              <p {...s('modules.twap.body')} />
              <span className="link-arrow" {...literal('TWAP')} />
            </a>
            <a className="x-link rvb-mod" href={docsUrl(DSPOT_DOCS.limit)} {...EXTERNAL}>
              <div className="rvb-ill">
                <LimitChart target={s('modules.limit.target')} filled={s('modules.limit.filled')} />
              </div>
              <span className="rvb-k" {...s('modules.limit.kicker')} />
              <h3 {...literal('dLIMIT')} />
              <p {...s('modules.limit.body')} />
              <span className="link-arrow" {...s('modules.limit.kicker')} />
            </a>
            <a className="x-link rvb-mod" href={docsUrl(DSPOT_DOCS.sltp)} {...EXTERNAL}>
              <div className="rvb-ill">
                <SltpChart takeProfit={s('modules.sltp.takeProfit')} stopLoss={s('modules.sltp.stopLoss')} />
              </div>
              <span className="rvb-k" {...s('modules.sltp.kicker')} />
              <h3 {...literal('dSLTP')} />
              <p {...s('modules.sltp.body')} />
              <span className="link-arrow" {...s('modules.sltp.kicker')} />
            </a>
            <a className="x-link rvb-mod" href={docsUrl(DSPOT_DOCS.swap)} {...EXTERNAL}>
              <div className="rvb-ill">
                <SwapRoutes solverQuote={s('modules.swap.solverQuote')} />
              </div>
              <span className="rvb-k" {...s('modules.swap.kicker')} />
              <h3 {...literal('Swap Aggregator')} />
              <p {...s('modules.swap.body')} />
              <span className="link-arrow" {...literal('Swap Aggregator')} />
            </a>
          </div>
          <div className="rvb-logos">
            <span className="rvb-cap" {...s('modules.solvers')} />
            <div className="rvb-marq">
              <ul>
                {MARQUEE.map(({ solver, labelled }, i) =>
                  labelled && solver.name === 'Magpie' ? (
                    // `data-logotype`: the name set as a wordmark, exempt from contrast (WCAG 1.4.3); see check-a11y.mjs.
                    <li key={i} className="r16b-mp" data-logotype="">
                      {/* eslint-disable-next-line @next/next/no-img-element -- a 26px logo in a CSS marquee */}
                      <img src={solver.src} alt="" loading="lazy" />
                      <span lang={textLang(solver.name, locale)}>{solver.name}</span>
                    </li>
                  ) : (
                    <li key={i}>
                      {/* eslint-disable-next-line @next/next/no-img-element -- a 26px logo in a CSS marquee */}
                      <img
                        src={solver.src}
                        alt={labelled ? solver.name : ''}
                        lang={labelled ? textLang(solver.name, locale) : undefined}
                        loading="lazy"
                      />
                    </li>
                  )
                )}
              </ul>
            </div>
          </div>
        </div>
      </section>

      <section className="rvb-sec">
        <div className="rb-wrap">
          <span className="eyebrow" {...s('best.eyebrow')} />
          <div className="section-head">
            <h2 {...s('best.title')} />
            <p className="lead" {...s('best.lead')} />
          </div>
          <div className="feature-grid r13-fg3 r15-row">
            <div>
              <div className="r15-ill" aria-hidden="true">
                <PricingChart
                  bestQuote={s('best.pricing.bestQuote')}
                  solver={s('best.pricing.solver')}
                  fallback={s('best.pricing.fallback')}
                />
              </div>
              <h4 {...s('best.pricing.title')} />
              <p {...s('best.pricing.body')} />
            </div>
            <div>
              <div className="r15-ill" aria-hidden="true">
                <CustodyChart wallet={s('best.custody.wallet')} untilFill={s('best.custody.untilFill')} />
              </div>
              <h4 {...s('best.custody.title')} />
              <p {...s('best.custody.body')} />
            </div>
            <div>
              <div className="r15-ill" aria-hidden="true">
                <SettlementChart
                  block={s('best.settlement.block')}
                  settled={s('best.settlement.settled')}
                  swap={s('best.settlement.swap')}
                />
              </div>
              <h4 {...s('best.settlement.title')} />
              <p {...s('best.settlement.body')} />
            </div>
          </div>
        </div>
      </section>

      <section className="rvb-sec ip-anchor" id="signing">
        <div className="rb-wrap">
          <span className="eyebrow" {...s('sign.eyebrow')} />
          <div className="section-head">
            <h2 {...s('sign.title')} />
            <p className="lead" {...s('sign.lead')} />
          </div>
          <SignWalk
            steps={STEPS.map((k) => ({
              kicker: s(`sign.${k}.kicker`),
              title: s(`sign.${k}.title`),
              body: s(`sign.${k}.body`),
            }))}
            windowLabel={text('sign.window.label')}
            windowLang={lang('sign.window.label')}
            prev={commonText('script.previousStep')}
            next={commonText('script.nextStep')}
          >
            <div className="bar">
              <i />
              <i />
              <i />
              <span className="t" {...s('sign.window.title')} />
              <span className="m" {...s('sign.window.typedData')} />
            </div>
            <div className="grp">
              <div className="gk">
                <span {...s('sign.window.step1')} />
                <span {...s('sign.window.example')} />
              </div>
              <div className="fv in" data-f="">
                <span {...s('sign.window.sell')} />
                <b {...literal('1.50 ETH')} />
              </div>
              <div className="fv in" data-f="">
                <span {...s('sign.window.limitPrice')} />
                <b {...s('sign.window.limitPriceValue')} />
              </div>
              <div className="fv key in" data-f="">
                <span {...s('sign.window.minimum')} />
                <b {...literal('6,000 USDC')} />
              </div>
              <div className="fv in" data-f="">
                <span {...s('sign.window.expires')} />
                <b {...s('sign.window.expiresValue')} />
              </div>
              <div className="sig in" data-sig="" {...s('sign.window.signed')} />
            </div>
            <div className="grp">
              <div className="gk">
                <span {...s('sign.window.step2')} />
              </div>
              <div data-l3="" lang={lang('sign.window.priceReached')}>
                <i />
                {rich('sign.window.priceReached')}
              </div>
            </div>
            <div className="grp" style={{ padding: '14px 0 0' }}>
              <div className="gk" style={{ padding: '0 18px' }}>
                <span {...s('sign.window.step3')} />
              </div>
              <div className="rvb-res ok">
                <span {...s('sign.window.fillOk')} />
                <b {...s('sign.window.filled')} />
              </div>
            </div>
            <div className="ft" {...s('sign.window.foot')} />
          </SignWalk>
          <p className="small muted" style={{ marginTop: '18px' }} {...s('sign.trigger')} />
        </div>
      </section>

      <section className="rvb-sec ip-anchor" id="compare">
        <div className="rb-wrap">
          <span className="eyebrow" {...s('compare.eyebrow')} />
          <div className="section-head">
            <h2 {...s('compare.title')} />
            <p className="lead" {...s('compare.lead')} />
          </div>
          <SwipeRow
            kind="r16b-table"
            className="compare-wrap r7-key"
            swipeLabel={swipeToCompare.text}
            swipeLang={swipeToCompare.lang}
          >
            {table(KEY_ROWS)}
          </SwipeRow>
          <ul className="cm-legend" aria-label={text('compare.legend.label')} lang={lang('compare.legend.label')}>
            {LEGEND.map((m) =>
              m === 'u' ? (
                <li key={m} lang={textLang(unconfirmed, locale)}>
                  {mark('u')} {unconfirmed}
                </li>
              ) : (
                <li key={m} {...s(`compare.legend.${legendKey[m]}`)} />
              )
            )}
          </ul>
          <details className="r7-full">
            <summary {...s('compare.showFull')} />
            <SwipeRow
              kind="r16b-table"
              className="compare-wrap"
              swipeLabel={swipeToCompare.text}
              swipeLang={swipeToCompare.lang}
            >
              {table(FULL_ROWS)}
            </SwipeRow>
          </details>
        </div>
      </section>

      <section className="rvb-sec">
        <div className="rb-wrap">
          <span className="eyebrow" {...s('builders.eyebrow')} />
          <div className="section-head">
            <h2 {...s('builders.title')} />
          </div>
          <div className="feature-grid">
            {BUILDERS.map((f) => {
              const title = s(f.title)
              return (
                <div key={f.body}>
                  <h4 lang={title.lang}>
                    <Icon name={f.icon} />
                    {title.children}
                  </h4>
                  <p {...s(f.body)} />
                </div>
              )
            })}
          </div>
          <h3 style={{ margin: '64px 0 24px' }} {...s('guides.title')} />
          <SwipeRow kind="r16b" className="grid g4" swipeLabel={swipe.text} swipeLang={swipe.lang}>
            {GUIDES.map((g) => (
              <a key={g.id} className="x-link guide-card" href={docsUrl(g.docs)} {...EXTERNAL}>
                <span className="k" {...s(`guides.${g.id}.kicker`)} />
                <h4 {...s(`guides.${g.id}.title`)} />
                <span className="link-arrow" {...s('guides.read')} />
              </a>
            ))}
          </SwipeRow>
        </div>
      </section>

      <section className="rvb-sec">
        <div className="rb-wrap">
          <span className="eyebrow" {...s('network.eyebrow')} />
          <div className="rvb-2col mid">
            <div>
              <h2 {...s('network.title')} />
              <p className="rvb-desc" {...s('network.body')} />
              <div className="cta-row" style={{ marginTop: '30px' }}>
                <a
                  className="x-link btn btn-ghost"
                  href={docsUrl(DSPOT_DOCS.root)}
                  {...EXTERNAL}
                  lang={lang('network.docs')}
                >
                  {rich('network.docs')} <Arrow />
                </a>
                <Link
                  className="link-arrow"
                  href={route(DSPOT_ROUTES.security)}
                  {...commonS('nav.securityAndAudits')}
                />
              </div>
            </div>
            <div className="rvb-sphere">
              <DspotSphere />
            </div>
          </div>
        </div>
      </section>

      <section className="rvb-sec">
        <div className="rb-wrap">
          <span className="eyebrow" {...s('faq.eyebrow')} />
          <div className="rvb-2col">
            <div>
              <h2 {...s('faq.title')} />
            </div>
            <RebuildFaq items={FAQ.map((k) => ({ id: k, q: s(`faq.${k}.q`), a: s(`faq.${k}.a`) }))} />
          </div>
        </div>
      </section>

      <section className="section closing">
        <div className="glow" />
        <div className="rb-wrap">
          <h2 {...s('closing.title')} />
          <p className="lead" {...s('closing.lead')} />
          <div className="cta-row">
            {startBuilding()}
            <Link className="btn btn-ghost" href={route(DSPOT_ROUTES.contact)} {...s('closing.talk')} />
          </div>
          <p className="small" style={{ marginTop: '22px' }}>
            <Link className="link-arrow" href={route(DSPOT_ROUTES.dperps)} {...s('closing.perps')} />
          </p>
        </div>
      </section>
    </div>
  )
}

/** The arrow after a button's label (the reference's `#i-arrow` symbol). */
function Arrow() {
  return <Icon name="arrow" />
}
