import Link from 'next/link'
import { getTranslations } from 'next-intl/server'
import type { CSSProperties, ReactNode } from 'react'
import { docsUrl, PORTAL_URL } from '@/app/lib/site'
import { localeHref } from '@/i18n/availability'
import type { Locale } from '@/i18n/locales'
import { richTags, textTags } from '@/i18n/rebuild/rich'
import { textLang } from '@/i18n/script'
import type { CopyLabels } from '../copy-button'
import { RebuildFaq } from '../faq'
import { KO_POSITIONS_MARKET } from '../home/home-model'
import { Icon, PerpsMark, type IconName } from '../line-icons'
import type { StringProps } from '../string-props'
import { SwipeRow } from '../swipe-row'
import { CodeTabs } from './code-tabs'
import { DPERPS_DOCS, DPERPS_ROUTES, JA_OVERRIDES, LIVE_VENUE_URL, PERPS_VENUES, dexsHeading } from './dperps-model'
import { PerpsHero } from './perps-hero'
import type { PerpsHeroText } from './perps-hero-engine'
import { PerpsHeroScreen } from './perps-hero-screen'
import './dperps.css'

const EXTERNAL = { target: '_blank', rel: 'noopener' } as const

/** The id the Perps API tab list takes its name from. */
const API_HEADING_ID = 'rb-dperps-api'

const WHO: { icon: IconName; title: string | null; body: string }[] = [
  { icon: 'kol', title: 'who.kols', body: 'who.kolsBody' },
  { icon: 'agent', title: 'who.groups', body: 'who.groupsBody' },
  // "DEXs" is a proper noun with no catalog entry (see `dexsHeading`).
  { icon: 'dex', title: null, body: 'who.dexsBody' },
  { icon: 'app', title: 'who.apps', body: 'who.appsBody' },
]

const ENGINE: { icon: IconName; title: string; body: string }[] = [
  { icon: 'eye', title: 'engine.pricing', body: 'engine.pricingBody' },
  { icon: 'bolt', title: 'engine.execution', body: 'engine.executionBody' },
  // The heading shares the screen's "Positions" tab string.
  { icon: 'layers', title: 'screen.positions.positions', body: 'engine.positionsBody' },
  { icon: 'globe', title: 'engine.hedging', body: 'engine.hedgingBody' },
  { icon: 'shield', title: 'engine.liquidations', body: 'engine.liquidationsBody' },
  { icon: 'check', title: 'engine.settlement', body: 'engine.settlementBody' },
  { icon: 'brush', title: 'engine.interface', body: 'engine.interfaceBody' },
  { icon: 'code', title: 'engine.api', body: 'engine.apiBody' },
]

const STEPS = [
  ['steps.connect', 'steps.connectBody'],
  ['steps.brand', 'steps.brandBody'],
  ['steps.earnings', 'steps.earningsBody'],
  ['steps.live', 'steps.liveBody'],
] as const

const FAQ = ['launch', 'kol', 'leverage', 'spot'] as const

/**
 * The rebuilt dPERPS page (SPEC RB-06) for `/dperps/`, `/ko/dperps/` and
 * `/jp/dperps/`: one composition, all copy from the rebuild catalog
 * (`rb.dperps`, plus `rb.common` for the shared words).
 *
 * A server component. The moving parts are client islands that receive
 * finished strings: the hero's exchange screen (`PerpsHero`), the swipe cue
 * under the card rows (`SwipeRow`) and the Perps API tabs (`CodeTabs`).
 *
 * Layout is dperps.css, transcribed from the reference. It relies on this
 * element sitting directly in `<main>` and on the sections being its direct
 * children, as they are in the reference.
 */
export async function RebuildDperps({ locale }: { locale: Locale }) {
  const t = await getTranslations({ locale, namespace: 'rb.dperps' })
  const common = await getTranslations({ locale, namespace: 'rb.common' })
  const text = (key: string) => t.markup(key, textTags(locale, 'dperps', key))
  const rich = (key: string): ReactNode => t.rich(key, richTags(locale, 'dperps', key))
  /** The language of one string, when it differs from the page's (#103). */
  const lang = (key: string) => textLang(text(key), locale)
  const s = (key: string): StringProps => ({ lang: lang(key), children: rich(key) })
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

  const cta = commonText('cta.setUpPerps')
  const swipe = commonText('script.swipe')
  const screenLabel = text('screen.label')

  /** The primary CTA: the partner portal, in the same tab (as on the home). */
  const setUp = () => (
    <a className="x-link btn btn-primary" href={PORTAL_URL} lang={cta.lang}>
      {cta.text} <Arrow />
    </a>
  )

  const heroText: PerpsHeroText = {
    market: pageText('screen.order.market'),
    buyLong: pageText('screen.order.buyLong'),
    sellShort: pageText('screen.order.sellShort'),
    long: commonText('script.long'),
    short: commonText('script.short'),
    notAvailable: commonText('script.notAvailable'),
    orderFilled: commonText('script.orderFilled'),
    orderFilledDetail: placeholders('script.orderFilledDetail', ['side', 'size', 'price']),
    positionClosed: commonText('script.positionClosed'),
    positionClosedDetail: placeholders('script.positionClosedDetail', ['market', 'side', 'lev', 'pnl']),
  }
  /** A page string as engine text. */
  function pageText(key: string) {
    return { text: text(key), lang: lang(key) }
  }
  /** A shared template with its placeholders left in, for the engine to fill. */
  function placeholders(key: string, names: string[]) {
    const value = common.markup(key, {
      ...textTags(locale, 'common', key),
      ...Object.fromEntries(names.map((n) => [n, `{${n}}`])),
    })
    return { text: value, lang: textLang(value, locale) }
  }

  // The chart's volume figure carries `data-vl` for the engine; the catalog's
  // tag spec cannot express a data attribute.
  const volume: StringProps = {
    lang: lang('screen.chart.volume'),
    children: t.rich('screen.chart.volume', {
      ...richTags(locale, 'dperps', 'screen.chart.volume'),
      t0: (c) => (
        <i className="u" data-vl="">
          {c}
        </i>
      ),
    }),
  }
  // An <img>, as the reference has it: perpshero.css sizes `.pw img`.
  const poweredBy: StringProps = {
    lang: lang('screen.status.poweredBy'),
    children: t.rich('screen.status.poweredBy', {
      ...richTags(locale, 'dperps', 'screen.status.poweredBy'),
      // eslint-disable-next-line @next/next/no-img-element -- a 12px mark inside the illustration
      t0: () => <img src="/rebuild/brand/orbs-mark.svg" alt="" />,
    }),
  }
  // The QuickSwap link takes the reference's `x-link` (external-link) class too.
  const subNote = t.rich('hero.subNote', {
    ...richTags(locale, 'dperps', 'hero.subNote'),
    t0: (c) => (
      <a className="x-link link-quiet" href={LIVE_VENUE_URL} {...EXTERNAL}>
        {c}
      </a>
    ),
  })

  const copied = commonText('script.copied')
  const pressCtrlC = commonText('script.pressCtrlC')
  const copiedToClipboard = commonText('script.copiedToClipboard')
  const copyNotAvailable = commonText('script.copyNotAvailable')
  const copyLabels: CopyLabels = {
    copy: text('api.copy'),
    copied: copied.text,
    failed: pressCtrlC.text,
    announceCopied: copiedToClipboard.text,
    announceFailed: copyNotAvailable.text,
    langs: {
      copy: lang('api.copy'),
      copied: copied.lang,
      failed: pressCtrlC.lang,
      announceCopied: copiedToClipboard.lang,
      announceFailed: copyNotAvailable.lang,
    },
  }
  const docsLink = (className: string) => (
    <a className={className} href={docsUrl(DPERPS_DOCS.perpsApi)} {...EXTERNAL} {...s('api.docs')} />
  )

  const positionsFeature: StringProps =
    locale === 'ja' ? { children: JA_OVERRIDES.positionsFeature } : s('screen.positions.positions')

  return (
    <div className="rb rb-dperps">
      <section className="hero band-dark dots pph">
        <div className="rb-wrap pph-top">
          <div>
            <nav className="breadcrumb" aria-label={text('hero.breadcrumbLabel')} lang={lang('hero.breadcrumbLabel')}>
              <Link href={route(DPERPS_ROUTES.home)} {...s('hero.breadcrumbHome')} />
              <span aria-hidden="true">/</span>
              <span {...commonS('nav.products')} />
              <span aria-hidden="true">/</span>
              <span lang={textLang('dPERPS', locale)}>dPERPS</span>
            </nav>
            <span className="eyebrow pm-label pink" lang={textLang('dPERPS', locale)}>
              [<PerpsMark />
              dPERPS ]
            </span>
            <h1 {...s('hero.title')} />
          </div>
          <div>
            <p className="lead" {...s('hero.lead')} />
            <div className="cta-row">
              {setUp()}
              <a className="x-link link-quiet" href={LIVE_VENUE_URL} {...EXTERNAL} {...s('hero.liveVenue')} />
            </div>
            <p className="sub-note" lang={lang('hero.subNote')}>
              {subNote}
            </p>
          </div>
        </div>
        <div className="rb-wrap pph-stage">
          <PerpsHero label={screenLabel} labelLang={textLang(screenLabel, locale)} text={heroText}>
            <PerpsHeroScreen
              s={s}
              volume={volume}
              poweredBy={poweredBy}
              docs={commonS('nav.docs')}
              privacy={commonS('footer.privacyPolicy')}
              positionsMarket={locale === 'ko' ? { children: KO_POSITIONS_MARKET } : undefined}
            />
          </PerpsHero>
        </div>
      </section>

      <section className="section band-dark" style={{ paddingTop: 0 }}>
        <div className="rb-wrap">
          <div className="econ-band">
            <div>
              <div className="lbl" {...s('econ.earningsLabel')} />
              <span className="fig light" {...s('econ.earnings')} />
              <p className="small" style={{ margin: '10px 0 0' }} {...s('econ.earningsNote')} />
            </div>
            <div>
              <div className="lbl" {...s('econ.whereLabel')} />
              <span className="fig light" {...s('econ.where')} />
              <p className="small" style={{ margin: '10px 0 0' }} {...s('econ.whereNote')} />
            </div>
            <div>
              <div className="lbl" {...s('econ.custodyLabel')} />
              <span className="fig light" {...s('econ.custody')} />
              <p className="small">
                <Link href={route(DPERPS_ROUTES.security)} {...commonS('nav.securityAndAudits')} />
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="rb-wrap">
          <div className="section-head r13-c">
            <span className="eyebrow pink" {...s('who.eyebrow')} />
            <h2 {...s('who.title')} />
          </div>
          <SwipeRow className="grid g4" swipeLabel={swipe.text} swipeLang={swipe.lang}>
            {WHO.map((w) => {
              const title = w.title
                ? s(w.title)
                : { lang: textLang(dexsHeading(locale), locale), children: dexsHeading(locale) }
              return (
                <div key={w.body} className="card">
                  <span className="icon-box pink">
                    <Icon name={w.icon} />
                  </span>
                  <h3 {...title} />
                  <p {...s(w.body)} />
                </div>
              )
            })}
          </SwipeRow>
        </div>
      </section>

      <section className="section line-top">
        <div className="rb-wrap">
          <div className="section-head r13-c">
            <span className="eyebrow pink" {...s('engine.eyebrow')} />
            <h2 {...s('engine.title')} />
          </div>
          <div className="feature-grid">
            {ENGINE.map((f) => {
              const title = f.body === 'engine.positionsBody' ? positionsFeature : s(f.title)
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
        </div>
      </section>

      <section className="section line-top">
        <div className="rb-wrap">
          <div className="section-head r13-c">
            <span className="eyebrow pink" {...s('steps.eyebrow')} />
            <h2 {...s('steps.title')} />
            <p className="lead" {...s('steps.lead')} />
          </div>
          <SwipeRow
            className="flow-strip"
            style={{ gridTemplateColumns: 'repeat(4,1fr)' }}
            swipeLabel={swipe.text}
            swipeLang={swipe.lang}
          >
            {STEPS.map(([title, body], i) => (
              <div key={title}>
                <span className="n">{String(i + 1).padStart(2, '0')}</span>
                <h4 {...s(title)} />
                <p {...s(body)} />
              </div>
            ))}
          </SwipeRow>
          <p className="r13-cta-c" style={{ marginTop: '28px' }}>
            {setUp()}
          </p>
        </div>
      </section>

      <section className="section band-dark">
        <div className="rb-wrap">
          <div className="split-head r13-c-wrap">
            <div className="section-head r13-c">
              <span className="eyebrow pink" {...s('venues.eyebrow')} />
              <h2 {...s('venues.title')} />
            </div>
          </div>
          <div className="venue-wall r9-vw">
            {PERPS_VENUES.map((v) => (
              <article key={v.id} className="vw-c">
                <div className="vw-top">
                  <span className="vw-mk r11-mkt">
                    <i
                      className={`r11-mk r11-${v.id}`}
                      style={{ WebkitMaskImage: `url(${v.src})`, maskImage: `url(${v.src})` } as CSSProperties}
                    />
                  </span>
                  <h3 className="vw-n" lang={textLang(v.name, locale)}>
                    {v.name}
                  </h3>
                </div>
              </article>
            ))}
            <a className="x-link vw-c vw-you" href={PORTAL_URL}>
              <span className="vw-plus" aria-hidden="true">
                +
              </span>
              <span className="vw-yt" {...s('venues.yours')} />
              <span className="vw-go" lang={cta.lang}>
                {cta.text} <Arrow />
              </span>
            </a>
          </div>
        </div>
      </section>

      <section className="section line-top">
        <div className="rb-wrap steps-wrap">
          <div>
            <span className="eyebrow pink" {...s('api.eyebrow')} />
            <h2 id={API_HEADING_ID} {...s('api.title')} />
            <p className="lead" style={{ marginTop: '20px' }} {...s('api.lead')} />
            <p style={{ marginTop: '24px' }}>{docsLink('x-link link-arrow')}</p>
          </div>
          <CodeTabs
            labelledBy={API_HEADING_ID}
            copyLabels={copyLabels}
            codeLang={textLang('REST', locale)}
            foot={
              <>
                <span {...s('api.illustrative')} />
                {docsLink('x-link')}
              </>
            }
          />
        </div>
      </section>

      <section className="section line-top">
        <div className="rb-wrap faq-grid">
          <div>
            <span className="eyebrow pink" {...s('faq.eyebrow')} />
            <h2 {...s('faq.title')} />
            <div className="risk" style={{ marginTop: '28px' }} {...s('faq.risk')} />
          </div>
          <RebuildFaq items={FAQ.map((k) => ({ id: k, q: s(`faq.${k}.q`), a: s(`faq.${k}.a`) }))} />
        </div>
      </section>

      <section className="section closing">
        <div className="glow" />
        <div className="rb-wrap">
          <h2 {...s('closing.title')} />
          <p className="lead" {...s('closing.lead')} />
          <div className="cta-row">
            {setUp()}
            <Link className="btn btn-ghost" href={route(DPERPS_ROUTES.contact)} {...s('closing.talk')} />
          </div>
        </div>
      </section>
    </div>
  )
}

/** The arrow after the primary CTA (the reference's `#i-arrow` symbol). */
function Arrow() {
  return <Icon name="arrow" />
}
