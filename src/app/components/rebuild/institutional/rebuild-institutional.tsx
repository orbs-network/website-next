import Link from 'next/link'
import { getTranslations } from 'next-intl/server'
import type { CSSProperties, ReactNode } from 'react'
import { docsUrl } from '@/app/lib/site'
import { INTEGRATION_COUNTS } from '@/content/shared/integrations'
import { localeHref } from '@/i18n/availability'
import type { Locale } from '@/i18n/locales'
import { richTags, textTags } from '@/i18n/rebuild/rich'
import { textLang } from '@/i18n/script'
import { Icon, type IconName } from '../line-icons'
import type { StringProps } from '../string-props'
import { SwipeRow } from '../swipe-row'
import { FlowBar, FlowCount, FlowStatus, FlowTicker } from './flow-ticker'
import { HubPause } from './hub-pause'
import { HubArt, LimitArt, SltpArt, SwapArt, TwapArt } from './institutional-illustrations'
import {
  FLOW_FILLED,
  FLOW_SLICES,
  INSTITUTIONAL_DOCS,
  INSTITUTIONAL_ROUTES,
  INSTITUTIONAL_SIGNERS,
  INSTITUTIONAL_VENUES,
  ORBS_GITHUB,
  VOLUME_FIGURE,
} from './institutional-model'
import './institutional.css'

const EXTERNAL = { target: '_blank', rel: 'noopener' } as const

/** The execution flow's three steps: the first two done, the third under way. */
const FLOW_STEPS: readonly { id: string; kicker: string; done: boolean }[] = [
  { id: 'placed', kicker: 'label.yourStack', done: true },
  { id: 'signed', kicker: 'flow.signed.kicker', done: true },
  { id: 'executed', kicker: 'flow.executed.kicker', done: false },
]

const USERS = ['desks', 'otc', 'treasuries', 'assetManagers', 'payments'] as const
const PARTNERS = ['wallets', 'custodians', 'exchanges', 'primeBrokers'] as const

const FEATURES: readonly { id: string; icon: IconName }[] = [
  { id: 'nonCustodial', icon: 'wallet' },
  { id: 'gasless', icon: 'gas' },
  { id: 'mev', icon: 'shield' },
  { id: 'permissionless', icon: 'code' },
  { id: 'robust', icon: 'bolt' },
  { id: 'whiteLabel', icon: 'brush' },
  { id: 'audit', icon: 'eye' },
  { id: 'contracts', icon: 'check' },
]

/**
 * The rebuilt Institutional page (SPEC RB-10) for `/institutional/`,
 * `/ko/institutional/` and `/jp/institutional/`: one composition, all copy
 * from the rebuild catalog (`rb.institutional`, plus `rb.common` for the
 * shared words and the swipe cue).
 *
 * A server component. The moving parts are client islands over
 * server-rendered markup: the hero's routing mesh, whose CSS animation stops
 * off screen (`HubPause`), the execution flow under it, which fills its order
 * slice by slice (`FlowTicker`), and the swipe cues under the card rows
 * (`SwipeRow`).
 *
 * Layout is institutional.css, transcribed from the reference. It relies on
 * this element sitting directly in `<main>` and on the sections being its
 * direct children, as they are in the reference.
 */
export async function RebuildInstitutional({ locale }: { locale: Locale }) {
  const t = await getTranslations({ locale, namespace: 'rb.institutional' })
  const common = await getTranslations({ locale, namespace: 'rb.common' })
  const text = (key: string) => t.markup(key, textTags(locale, 'institutional', key))
  const rich = (key: string): ReactNode => t.rich(key, richTags(locale, 'institutional', key))
  /** The language of one string, when it differs from the page's (#103). */
  const lang = (key: string) => textLang(text(key), locale)
  const s = (key: string): StringProps => ({ lang: lang(key), children: rich(key) })
  /** A name, figure or ticker: not catalog copy, the same in every language. */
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

  const talk = (
    <Link className="btn btn-primary" href={route(INSTITUTIONAL_ROUTES.contact)} lang={lang('closing.talk')}>
      {rich('closing.talk')} <Icon name="arrow" />
    </Link>
  )
  const swipe = commonText('script.swipe')
  const flowLabel = text('flow.label')
  /** A shared template with its placeholders left in, for the ticker to fill. */
  const template = (key: string, names: string[]) => {
    const value = common.markup(key, {
      ...textTags(locale, 'common', key),
      ...Object.fromEntries(names.map((n) => [n, `{${n}}`])),
    })
    return { text: value, lang: textLang(value, locale) }
  }

  /** A product card: its picture, kicker, name, line and the guide's link words. */
  const product = (docs: keyof typeof INSTITUTIONAL_DOCS, art: ReactNode, kicker: StringProps, name: string) => (
    <a className="x-link card" href={docsUrl(INSTITUTIONAL_DOCS[docs])} {...EXTERNAL}>
      <div className="r15-ill" aria-hidden="true">
        {art}
      </div>
      <span className="r13-k" {...kicker} />
      <h3 {...literal(name)} />
      <p {...s(`products.${docs}.body`)} />
      <span className="link-arrow" {...(docs === 'swap' ? literal(name) : kicker)} />
    </a>
  )

  const chips = (keys: readonly string[], group: string) => (
    <div className="ip-chips" style={{ marginTop: '14px' }}>
      {keys.map((k) => (
        <span key={k} className="chip" {...s(`paths.${group}.${k}`)} />
      ))}
    </div>
  )

  return (
    <div className="rb rb-institutional">
      <section className="hero dots ip-hero wide r7-ihero">
        <div className="rb-wrap hero-grid r13-ihero">
          <div>
            <nav className="breadcrumb" aria-label={text('hero.breadcrumbLabel')} lang={lang('hero.breadcrumbLabel')}>
              <Link href={route(INSTITUTIONAL_ROUTES.home)} {...s('hero.breadcrumbHome')} />
              <span aria-hidden="true">/</span>
              <span {...commonS('nav.institutional')} />
            </nav>
            <span className="eyebrow accent" {...s('hero.eyebrow')} />
            <h1 {...s('hero.title')} />
            <p className="lead" {...s('hero.lead')} />
            <div className="cta-row">
              {talk}
              <a className="x-link link-quiet" href={ORBS_GITHUB} {...EXTERNAL} {...s('hero.github')} />
            </div>
          </div>
          <HubPause>
            <HubArt />
          </HubPause>
        </div>
        <div className="rb-wrap r7-flow">
          <FlowTicker start={FLOW_FILLED} total={FLOW_SLICES} label={flowLabel} lang={textLang(flowLabel, locale)}>
            <div className="hd">
              <span className="t" {...s('flow.title')} />
              <span className="m" {...s('flow.example')} />
            </div>
            <div className="ord">
              {(['order', 'type', 'limit'] as const).map((k) => (
                <div key={k}>
                  <span {...s(`flow.${k}.label`)} />
                  <b {...s(`flow.${k}.value`)} />
                </div>
              ))}
            </div>
            <ol className="xs">
              {FLOW_STEPS.map((step, i) => (
                <li key={step.id} className={step.done ? 'done' : 'now'}>
                  <span className="n">{i + 1}</span>
                  <div>
                    <span className="k" {...s(step.kicker)} />
                    <h4 {...s(`flow.${step.id}.title`)} />
                    <p {...s(`flow.${step.id}.body`)} />
                  </div>
                  {step.done ? (
                    <span className="s" {...s('flow.done')} />
                  ) : (
                    <FlowStatus
                      initial={s('flow.executing')}
                      executing={commonText('script.executing')}
                      complete={commonText('script.complete')}
                    />
                  )}
                </li>
              ))}
            </ol>
            <div className="prog">
              <div className="pl">
                <span {...s('flow.slices')} />
                <FlowCount initial={s('flow.count')} template={template('script.sliceCount', ['k', 'n'])} />
              </div>
              <div className="pt">
                <FlowBar />
              </div>
              <div className="ft" {...s('flow.footnote')} />
            </div>
          </FlowTicker>
        </div>
      </section>

      <section className="section tight" style={{ paddingTop: 0 }}>
        <div className="rb-wrap">
          <p className="r7-proof" {...s('proof.line')} />
          <div className="ip-stats r13-even" style={{ '--n': 3 } as CSSProperties}>
            <div>
              <span className="fig" {...literal(locale === 'ja' ? VOLUME_FIGURE.ja : VOLUME_FIGURE.en)} />
              <div className="lbl" {...s('proof.volume')} />
            </div>
            <div>
              <span className="fig" {...s('proof.chains')} />
              <div className="lbl" {...s('proof.chainsLabel')} />
            </div>
            <div>
              <span className="fig">{INTEGRATION_COUNTS.venueCount}</span>
              <div className="lbl" {...s('proof.venues')} />
            </div>
          </div>
        </div>
      </section>

      <section className="section line-top">
        <div className="rb-wrap two-col" style={{ alignItems: 'start' }}>
          <div>
            <span className="eyebrow" {...s('forged.eyebrow')} />
            <h2 {...s('forged.title')} />
          </div>
          <div>
            <p className="lead" style={{ margin: 0 }} {...s('forged.lead')} />
            <div className="rvc-proven">
              <span className="eyebrow" {...s('forged.record.eyebrow')} />
              <h3 {...s('forged.record.title')} />
              <p {...s('forged.record.body')} />
            </div>
          </div>
        </div>
        <div className="rb-wrap r21-venues">
          <div className="ip-words-cap" {...s('forged.venuesCaption')} />
          <div className="ip-words lg-row">
            {/* The name sits on the wordmark, not on an image: the theme hides one of the two with display: none. */}
            {INSTITUTIONAL_VENUES.map((v) => (
              <span
                key={v.name}
                className="wordmark lg"
                role="img"
                aria-label={v.name}
                lang={textLang(v.name, locale)}
                style={{ '--h': `${v.height}px` } as CSSProperties}
              >
                {/* eslint-disable-next-line @next/next/no-img-element -- wordmark; next/image would not optimise the SVGs */}
                <img className={v.mono ? 'thm-l mw' : 'thm-l'} src={v.light} alt="" loading="lazy" />
                {/* eslint-disable-next-line @next/next/no-img-element -- the same wordmark for the dark theme */}
                <img className="thm-d" src={v.dark} alt="" loading="lazy" />
              </span>
            ))}
          </div>
        </div>
      </section>

      <section className="section line-top">
        <div className="rb-wrap">
          <div className="section-head">
            <span className="eyebrow accent" {...s('products.eyebrow')} />
            <h2 {...s('products.title')} />
            <p className="lead" {...s('products.lead')} />
          </div>
          <SwipeRow kind="r16b" className="grid g4 r13-prod r15-row" swipeLabel={swipe.text} swipeLang={swipe.lang}>
            {product(
              'twap',
              <TwapArt slices={[1, 2, 3, 4].map((n) => s(`products.twap.slice${n}`))} />,
              literal('TWAP'),
              'dTWAP'
            )}
            {product(
              'limit',
              <LimitArt target={s('products.limit.target')} filled={s('products.limit.filled')} />,
              s('products.limit.kicker'),
              'dLIMIT'
            )}
            {product(
              'sltp',
              <SltpArt takeProfit={s('products.sltp.takeProfit')} stopLoss={s('products.sltp.stopLoss')} />,
              s('products.sltp.kicker'),
              'dSLTP'
            )}
            {product(
              'swap',
              <SwapArt solverQuote={s('products.swap.solverQuote')} />,
              s('products.swap.kicker'),
              'Swap Aggregator'
            )}
          </SwipeRow>
        </div>
      </section>

      <section className="section line-top">
        <div className="rb-wrap two-col" style={{ alignItems: 'start' }}>
          <div>
            <span className="eyebrow" {...s('custody.eyebrow')} />
            <h2 {...s('custody.title')} />
            <p className="lead" style={{ marginTop: '20px' }} {...s('custody.lead')} />
            <p className="rvc-signer" {...s('custody.signer')} />
            <p className="ip-quote" style={{ marginTop: '30px' }} {...s('custody.quote')} />
          </div>
          <div>
            <div className="ip-stack" aria-label={text('custody.stack.label')} lang={lang('custody.stack.label')}>
              <div className="ip-layer">
                <span className="lk" {...s('label.yourStack')} />
                <div>
                  <b {...s('custody.stack.policy.title')} />
                  <span {...s('custody.stack.policy.body')} />
                </div>
              </div>
              <div className="ip-layer">
                <span className="lk" {...s('custody.stack.signer.kicker')} />
                <div>
                  <b {...s('custody.stack.signer.title')} />
                  <div className="ip-chips">
                    {INSTITUTIONAL_SIGNERS.map((name) => (
                      <span key={name} className="chip" {...literal(name)} />
                    ))}
                  </div>
                </div>
              </div>
              <div className="ip-layer hl">
                <span className="lk" {...literal('Orbs')} />
                <div>
                  <b {...s('custody.stack.execution.title')} />
                  <span {...s('custody.stack.execution.body')} />
                </div>
              </div>
              <div className="ip-layer">
                <span className="lk" {...s('custody.stack.onchain.kicker')} />
                <div>
                  <b {...s('custody.stack.onchain.title')} />
                  <span {...s('custody.stack.onchain.body')} />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="section band-dark">
        <div className="rb-wrap">
          <div className="section-head">
            <span className="eyebrow pink" {...s('paths.eyebrow')} />
            <h2 {...s('paths.title')} />
          </div>
          <SwipeRow kind="r16b" className="grid g2" swipeLabel={swipe.text} swipeLang={swipe.lang}>
            <div className="card">
              <span className="icon-box pink">
                <Icon name="bank" />
              </span>
              <h3 {...s('paths.users.title')} />
              <p {...s('paths.users.body')} />
              <span className="rvc-who" {...s('paths.who')} />
              {chips(USERS, 'users')}
            </div>
            <div className="card">
              <span className="icon-box pink">
                <Icon name="layers" />
              </span>
              <h3 {...s('paths.partners.title')} />
              <p {...s('paths.partners.body')} />
              <span className="rvc-who" {...s('paths.who')} />
              {chips(PARTNERS, 'partners')}
            </div>
          </SwipeRow>
        </div>
      </section>

      <section className="section">
        <div className="rb-wrap">
          <div className="section-head">
            <span className="eyebrow accent" {...s('features.eyebrow')} />
            <h2 {...s('features.title')} />
          </div>
          <div className="feature-grid r7-fg">
            {FEATURES.map((f) => (
              <div key={f.id}>
                <h4 lang={lang(`features.${f.id}.title`)}>
                  <Icon name={f.icon} />
                  {rich(`features.${f.id}.title`)}
                </h4>
                <p {...s(`features.${f.id}.body`)} />
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section closing">
        <div className="glow" />
        <div className="rb-wrap">
          <h2 {...s('products.title')} />
          <p className="lead" {...s('closing.lead')} />
          <div className="cta-row">
            {talk}
            <Link
              className="btn btn-ghost"
              href={route(INSTITUTIONAL_ROUTES.security)}
              {...commonS('nav.securityAndAudits')}
            />
          </div>
        </div>
      </section>
    </div>
  )
}
