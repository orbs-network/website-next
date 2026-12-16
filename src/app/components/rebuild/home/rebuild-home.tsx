import Link from 'next/link'
import { getTranslations } from 'next-intl/server'
import type { CSSProperties, ReactNode } from 'react'
import { LiveStat } from '@/app/components/rebuild/live-stat'
import { formatStake, GUARDIANS_FALLBACK, STAKE_FALLBACK } from '@/app/lib/network-stats/format'
import { docsUrl, PORTAL_URL } from '@/app/lib/site'
import { localeHref } from '@/i18n/availability'
import type { Locale } from '@/i18n/locales'
import { richTags, textTags } from '@/i18n/rebuild/rich'
import { textLang } from '@/i18n/script'
import type { CopyLabels } from '../copy-button'
import { AgentsBand } from './agents-band'
import { BrandCycle } from './brand-cycle'
import { HeroScreen } from './hero-screen'
import { CHAINS, HOME_DOCS, HOME_ROUTES, KO_POSITIONS_MARKET, VENUES, type Venue } from './home-model'
import { SpotWidget, type Copy, type SpotWidgetCopy } from './spot-widget'
import { NewsletterSignup, type NewsletterCopy } from './newsletter-signup'
import { SwipeRow } from '../swipe-row'
import './home.css'

const EXTERNAL = { target: '_blank', rel: 'noopener' } as const

/** The arrow after the primary CTA (the reference's `#i-arrow` symbol). */
function Arrow() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M5 12h14M13 6l6 6-6 6" />
    </svg>
  )
}

/**
 * The rebuilt home page (SPEC RB-05) for `/`, `/ko/` and `/jp/`: one
 * composition, all copy from the rebuild catalog (`rb.home`).
 *
 * A server component. The moving parts are small client islands that receive
 * finished strings: the hero's trading screen (`HeroExchange`), the brand
 * card (`BrandCycle`), the dSPOT widget (`SpotWidget`), the swipe cue under
 * the cards (`SwipeRow`), the two live network figures (`LiveStat`), the
 * coding-agents tabs (`AgentTabs`) and the newsletter form (`NewsletterSignup`).
 *
 * Layout is home.css, transcribed from the reference. It relies on this
 * element sitting directly in `<main>` and on the sections being its direct
 * children, as they are in the reference.
 */
export async function RebuildHome({ locale }: { locale: Locale }) {
  const t = await getTranslations({ locale, namespace: 'rb.home' })
  const common = await getTranslations({ locale, namespace: 'rb.common' })
  const text = (key: string) => t.markup(key, textTags(locale, 'home', key))
  const rich = (key: string): ReactNode => t.rich(key, richTags(locale, 'home', key))
  /** Props for an element holding one string: the words and their language (#103). */
  const lang = (key: string) => textLang(text(key), locale)
  const s = (key: string) => ({ lang: lang(key), children: rich(key) })
  const copy = (key: string): Copy => ({ node: rich(key), lang: lang(key) })
  const route = (path: string) => localeHref(path, locale)

  const cta = common.markup('cta.setUpPerps', textTags(locale, 'common', 'cta.setUpPerps'))
  const orderToast = common.markup('script.orderToast', {
    ...textTags(locale, 'common', 'script.orderToast'),
    size: '{size}',
  })
  const swipe = common.markup('script.swipe', textTags(locale, 'common', 'script.swipe'))
  /** A plain string and its language, from the shared catalog. */
  const commonText = (key: string) => {
    const value = common.markup(key, textTags(locale, 'common', key))
    return { text: value, lang: textLang(value, locale) }
  }
  /** As above, from the home catalog. */
  const homeText = (key: string) => ({ text: text(key), lang: lang(key) })
  /** Legacy-catalog strings: the newsletter states the rebuild catalog has no words for. */
  const legacy = await getTranslations({ locale, namespace: 'pages.home.newsletter' })
  const pending = await getTranslations({ locale, namespace: 'needsOrbsCopy.newsletter' })
  const plain = (value: string) => ({ text: value, lang: textLang(value, locale) })

  const copied = commonText('script.copied')
  const pressCtrlC = commonText('script.pressCtrlC')
  const copiedToClipboard = commonText('script.copiedToClipboard')
  const copyNotAvailable = commonText('script.copyNotAvailable')
  const copyLabels: CopyLabels = {
    copy: text('agents.copy'),
    label: text('agents.copyLabel'),
    copied: copied.text,
    failed: pressCtrlC.text,
    announceCopied: copiedToClipboard.text,
    announceFailed: copyNotAvailable.text,
    langs: {
      copy: lang('agents.copy'),
      label: lang('agents.copyLabel'),
      copied: copied.lang,
      failed: pressCtrlC.lang,
      announceCopied: copiedToClipboard.lang,
      announceFailed: copyNotAvailable.lang,
    },
  }

  const newsletter: NewsletterCopy = {
    title: rich('newsletter.title'),
    titleLang: lang('newsletter.title'),
    description: rich('newsletter.description'),
    descriptionLang: lang('newsletter.description'),
    emailLabel: homeText('newsletter.emailLabel'),
    subscribe: homeText('newsletter.subscribe'),
    sending: plain(legacy('sending')),
    pending: plain(pending('checkInbox')),
    confirmed: homeText('newsletter.success'),
    failed: plain(legacy('failed')),
    confirmFailed: plain(pending('confirmFailed')),
    emailRequired: commonText('script.emailRequired'),
    emailInvalid: commonText('script.emailInvalid'),
  }
  const screenLabel = text('hero.screen.label')

  const spot: SpotWidgetCopy = {
    label: text('spot.widget.label'),
    labelLang: textLang(text('spot.widget.label'), locale),
    tabs: {
      twap: { node: 'TWAP' },
      limit: copy('hero.screen.limit'),
      sltp: copy('spot.widget.tabSltp'),
      swap: copy('hero.screen.tabSwap'),
    },
    caps: {
      swap: copy('spot.widget.capSwap'),
      limit: copy('spot.widget.capLimit'),
      twap: copy('spot.widget.capTwap'),
      sltp: copy('spot.widget.capSltp'),
    },
    youPay: copy('spot.widget.youPay'),
    youReceive: copy('spot.widget.youReceive'),
    rate: copy('spot.widget.rate'),
    bestRoute: copy('spot.widget.bestRoute'),
    formerly: copy('spot.widget.formerly'),
    limitSell: copy('spot.widget.limitSell'),
    limitLevel: copy('spot.widget.limitLevel'),
    limitFilled: copy('spot.widget.limitFilled'),
    twapSell: copy('spot.widget.twapSell'),
    twapFilled: copy('spot.widget.twapFilled'),
    twapTrades: copy('spot.widget.twapTrades'),
    twapInterval: copy('spot.widget.twapInterval'),
    sltpPosition: copy('spot.widget.sltpPosition'),
    sltpTakeProfit: copy('spot.widget.sltpTakeProfit'),
    sltpEntry: copy('spot.widget.sltpEntry'),
    sltpStopLoss: copy('spot.widget.sltpStopLoss'),
    sltpHit: copy('spot.widget.sltpHit'),
  }

  const venue = (v: Venue, copyIndex: number) => {
    const hidden = copyIndex > 0
    return (
      <span
        key={`${copyIndex}-${v.name}`}
        className={v.icon ? 'wordmark lg lg-ic' : 'wordmark lg'}
        aria-hidden={hidden || undefined}
        style={{ '--h': `${v.height}px` } as CSSProperties}
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- logos at a CSS-set height; next/image would not optimise the SVGs */}
        <img
          src={v.src}
          alt={hidden || v.icon ? '' : v.name}
          lang={hidden || v.icon ? undefined : textLang(v.name, locale)}
          className={[v.icon && 'mono', v.keep && 'r17-keep'].filter(Boolean).join(' ') || undefined}
        />
        {v.icon && <b lang={textLang(v.name, locale)}>{v.name}</b>}
        {v.perps && <em {...s('hero.screen.tabPerps')} />}
      </span>
    )
  }

  return (
    <div className="rb rb-home">
      <section className="hero dots">
        <div className="rb-wrap hero-grid">
          <div>
            <span className="eyebrow" {...s('hero.eyebrow')} />
            <h1 {...s('hero.title')} />
            <p className="lead" {...s('hero.lead')} />
            <div className="cta-row">
              <a className="x-link btn btn-primary" href={PORTAL_URL} lang={textLang(cta, locale)}>
                {cta} <Arrow />
              </a>
              <a
                className="x-link link-quiet"
                href={docsUrl(HOME_DOCS.perpsApi)}
                {...EXTERNAL}
                {...s('hero.apiDocs')}
              />
            </div>
          </div>
          <HeroScreen
            s={s}
            label={screenLabel}
            labelLang={textLang(screenLabel, locale)}
            orderToast={orderToast}
            positionsMarket={locale === 'ko' ? { children: KO_POSITIONS_MARKET } : undefined}
          />
        </div>
      </section>

      <section className="proof-band">
        <div className="rb-wrap">
          <div className="pb-stats">
            {(['venues', 'markets', 'chains'] as const).map((k) => (
              <div key={k}>
                <span className="fig light" {...s(`proof.${k}`)} />
                <div className="lbl" {...s(`proof.${k}Label`)} />
              </div>
            ))}
          </div>
          <div className="pb-chains">
            <span className="pb-k" lang={lang('proof.liveOn')}>
              <i />
              {rich('proof.liveOn')}
            </span>
            {CHAINS.map((c) => (
              <span key={c.name} className="pb-chain" lang={textLang(c.name, locale)}>
                {/* eslint-disable-next-line @next/next/no-img-element -- 16px decorative icon; the name follows as text */}
                <img className="ci mono" src={c.src} alt="" />
                {c.name}
              </span>
            ))}
            <span className="pb-chain more" {...s('proof.anyChain')} />
          </div>
        </div>
        <div className="pb-logos">
          <div className="cap" id="rb-home-built-on" {...s('proof.builtOn')} />
          {/*
            Focusable so a keyboard can pause it too (home.css): moving content
            needs a way to stop it that does not depend on a pointer.
          */}
          <div className="marquee" role="group" aria-labelledby="rb-home-built-on" tabIndex={0}>
            <div className="marquee-track">
              {VENUES.map((v) => venue(v, 0))}
              {VENUES.map((v) => venue(v, 1))}
            </div>
          </div>
        </div>
      </section>

      <section className="section line-top why-orbs" id="why">
        <div className="rb-wrap">
          <div className="why-head">
            <span className="eyebrow pink" {...s('why.eyebrow')} />
            <h2 className="why-h" {...s('why.title')} />
            <p className="lead why-lead" {...s('why.lead')} />
          </div>
          <SwipeRow className="why-grid" swipeLabel={swipe} swipeLang={textLang(swipe, locale)}>
            <article className="why-card">
              <div className="wv wv-book" aria-hidden="true">
                <div className="wv-bar">
                  <span className="wv-k" lang={lang('why.engine.tag')}>
                    <i />
                    {rich('why.engine.tag')}
                  </span>
                  <span className="wv-r" {...s('why.engine.market')} />
                </div>
                <div className="ob">
                  {BOOK_ASKS.map(([p, q, depth, delay]) => (
                    <div key={p} className="ob-r a" style={{ '--d': depth, '--t': delay } as CSSProperties}>
                      <span>{p}</span>
                      <span>{q}</span>
                    </div>
                  ))}
                  <div className="ob-mid">
                    <b data-v="64,218.5">64,218.5</b>
                    <span {...s('hero.screen.mark')} />
                  </div>
                  {BOOK_BIDS.map(([p, q, depth, delay]) => (
                    <div key={p} className="ob-r b" style={{ '--d': depth, '--t': delay } as CSSProperties}>
                      <span>{p}</span>
                      <span>{q}</span>
                    </div>
                  ))}
                </div>
              </div>
              <h3 {...s('why.engine.title')} />
              <p {...s('why.engine.body')} />
              <p className="why-vs" {...s('why.engine.instead')} />
            </article>
            <article className="why-card">
              <div className="wv wv-hedge" aria-hidden="true">
                <div className="wv-bar">
                  <span className="wv-k" lang={lang('why.hedging.tag')}>
                    <i />
                    {rich('why.hedging.tag')}
                  </span>
                  <span className="wv-r" {...s('why.hedging.venues')} />
                </div>
                <HedgeDiagram position={s('why.hedging.position')} />
              </div>
              <h3 {...s('why.hedging.title')} />
              <p {...s('why.hedging.body')} />
              <p className="why-vs" {...s('why.hedging.instead')} />
            </article>
            <article className="why-card">
              <BrandCycle>
                <div className="wv-bar">
                  <span className="wv-k" lang={lang('why.brand.tag')}>
                    <i />
                    {rich('why.brand.tag')}
                  </span>
                  <span className="wv-r mono">yourexchange.xyz</span>
                </div>
                <div className="br-body">
                  <div className="br-top">
                    <span className="br-logo">Y</span>
                    <span className="br-name" {...s('hero.screen.brand1')} />
                    <span className="br-mk" {...s('why.brand.market')} />
                  </div>
                  <div className="br-sw">
                    <span {...s('why.brand.color')} />
                    <i />
                    <i />
                    <i />
                    <i />
                  </div>
                  <svg className="br-ch" viewBox="0 0 240 34" preserveAspectRatio="none" focusable="false">
                    <path
                      className="br-a"
                      d="M0 28 L20 26 L40 29 L60 22 L80 24 L100 17 L120 20 L140 13 L160 16 L180 9 L200 12 L220 5 L240 7 L240 34 L0 34 Z"
                    />
                    <path
                      className="br-l"
                      d="M0 28 L20 26 L40 29 L60 22 L80 24 L100 17 L120 20 L140 13 L160 16 L180 9 L200 12 L220 5 L240 7"
                    />
                  </svg>
                  <div className="br-btns">
                    <span className="on" {...s('why.brand.long')} />
                    <span {...s('why.brand.short')} />
                  </div>
                </div>
              </BrandCycle>
              <h3 {...s('why.brand.title')} />
              <p {...s('why.brand.body')} />
              <p className="why-vs" {...s('why.brand.instead')} />
            </article>
            <article className="why-card">
              <div className="wv wv-key" aria-hidden="true">
                <div className="wv-bar">
                  <span className="wv-k" lang={lang('why.key.tag')}>
                    <i />
                    {rich('why.key.tag')}
                  </span>
                  <span className="wv-r mono">0x7a3…e91f</span>
                </div>
                <div className="ky-body">
                  <div className="ky-row yes">
                    <span className="ky-ico">
                      <svg
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <path d="M7 20V4M3.5 7.5 7 4l3.5 3.5M17 4v16M13.5 16.5 17 20l3.5-3.5" />
                      </svg>
                    </span>
                    <span>
                      <b {...s('why.key.trade')} />
                      <small {...s('why.key.allowed')} />
                    </span>
                    <span className="ky-tg" />
                  </div>
                  <div className="ky-row no">
                    <span className="ky-ico">
                      <svg
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <rect x="5" y="11" width="14" height="9" rx="1" />
                        <path d="M8 11V8a4 4 0 0 1 8 0v3" />
                      </svg>
                    </span>
                    <span>
                      <b {...s('why.key.withdraw')} />
                      <small {...s('why.key.needsWallet')} />
                    </span>
                    <span className="ky-tg" />
                  </div>
                </div>
              </div>
              <h3 {...s('why.key.title')} />
              <p {...s('why.key.body')} />
              <p className="why-vs" {...s('why.key.instead')} />
            </article>
          </SwipeRow>
          <div className="cta-row why-cta">
            <Link className="link-arrow" href={route(HOME_ROUTES.dperps)} {...s('why.explore')} />
          </div>
        </div>
      </section>

      <section className="section line-top" id="spot">
        <div className="rb-wrap two-col spot-cols">
          <div>
            <span className="eyebrow" {...s('spot.eyebrow')} />
            <h2 {...s('spot.title')} />
            <p className="lead spot-lead" {...s('spot.lead')} />
            {/* A section's own CTAs, as on the dSPOT page: a ghost button for the main
                one, an arrow link beside it. The quiet link is the hero's, under a primary. */}
            <div className="cta-row" style={{ marginTop: '28px' }}>
              <Link className="btn btn-ghost" href={route(HOME_ROUTES.dspot)} lang={lang('spot.explore')}>
                {rich('spot.explore')} <Arrow />
              </Link>
              <a
                className="x-link link-arrow"
                href={docsUrl(HOME_DOCS.spotQuickstart)}
                {...EXTERNAL}
                {...s('spot.quickstart')}
              />
            </div>
          </div>
          <SpotWidget copy={spot} />
        </div>
      </section>

      <AgentsBand locale={locale} s={s} text={text} copyLabels={copyLabels} />

      <section className="section line-top net-band">
        <div className="rb-wrap net">
          <div>
            <span className="eyebrow" {...s('network.eyebrow')} />
            <h2 {...s('network.title')} />
            <p className="lead" style={{ marginTop: '20px' }} {...s('network.lead')} />
            <div className="net-links">
              <Link className="link-arrow" href={route(HOME_ROUTES.staking)} {...s('network.staking')} />
              <Link className="link-arrow" href={route(HOME_ROUTES.overview)} {...s('network.howItWorks')} />
            </div>
          </div>
          <div className="net-card">
            <div className="net-card-top">
              {/* eslint-disable-next-line @next/next/no-img-element -- SVG mark; next/image would not optimise it */}
              <img src="/rebuild/brand/orbs-mark.svg" alt="" width={72} height={72} />
              <div>
                <b>ORBS</b>
                <span {...s('network.cardTagline')} />
              </div>
            </div>
            <div className="net-stats">
              <div>
                <span className="net-fig">
                  <LiveStat kind="total" locale={locale}>
                    {formatStake(STAKE_FALLBACK, locale)}
                  </LiveStat>
                </span>
                <div className="lbl" {...s('network.staked')} />
              </div>
              <div>
                <span className="net-fig">
                  <LiveStat kind="committee" locale={locale}>
                    {GUARDIANS_FALLBACK}
                  </LiveStat>
                </span>
                <div className="lbl" {...s('network.guardians')} />
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="section closing">
        <div className="glow" />
        <div className="rb-wrap">
          <h2 {...s('closing.title')} />
          <p className="lead" {...s('closing.lead')} />
          <div className="cta-row">
            <a className="x-link btn btn-primary" href={PORTAL_URL} lang={textLang(cta, locale)}>
              {cta} <Arrow />
            </a>
            <Link className="btn btn-ghost" href={route(HOME_ROUTES.contact)} {...s('closing.talk')} />
            {/* With the section's other ways forward, not stranded under the sign-up form. */}
            <Link className="link-arrow" href={route(HOME_ROUTES.faq)} {...s('closing.faq')} />
          </div>
          <NewsletterSignup copy={newsletter} locale={locale} />
        </div>
      </section>
    </div>
  )
}

/** The "Liquidity from day one" card: one position fanned out to four venues. */
function HedgeDiagram({ position }: { position: { lang?: 'en'; children: ReactNode } }) {
  const venues = [
    { y: 12, w: 46 },
    { y: 44, w: 36 },
    { y: 76, w: 50 },
    { y: 108, w: 30 },
  ]
  const flows = [
    { d: 'M151 70 C172 70 170 22 192 22', f: '' },
    { d: 'M151 70 C172 70 172 54 192 54', f: ' f2' },
    { d: 'M151 70 C172 70 172 86 192 86', f: ' f3' },
    { d: 'M151 70 C172 70 170 118 192 118', f: ' f4' },
  ]
  return (
    <svg className="hg" viewBox="0 0 280 140" preserveAspectRatio="xMidYMid meet" focusable="false">
      <defs>
        <linearGradient id="hgGrad" gradientUnits="userSpaceOnUse" x1="90" y1="0" x2="200" y2="0">
          <stop offset="0" stopColor="#da88de" />
          <stop offset=".55" stopColor="#5e75e8" />
          <stop offset="1" stopColor="#80c6eb" />
        </linearGradient>
        <radialGradient id="hgHub">
          <stop offset="0" stopColor="#5e75e8" stopOpacity=".5" />
          <stop offset="1" stopColor="#5e75e8" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect x="8" y="55" width="82" height="30" fill="#da88de" fillOpacity=".1" stroke="#da88de" strokeOpacity=".65" />
      <text className="hg-t" x="49" y="73.5" textAnchor="middle" lang={position.lang}>
        {position.children}
      </text>
      <path className="hg-base" d="M90 70 H121" />
      <path className="hg-flow" d="M90 70 H121" />
      {flows.map((f) => (
        <g key={f.d}>
          <path className="hg-base" d={f.d} />
          <path className={`hg-flow${f.f}`} d={f.d} />
        </g>
      ))}
      <circle cx="136" cy="70" r="30" fill="url(#hgHub)" />
      <circle className="hg-hub" cx="136" cy="70" r="15" fill="#0d0d10" stroke="url(#hgGrad)" strokeWidth="2" />
      <image className="r21-hubmark" href="/rebuild/brand/orbs-mark.svg" x="125.5" y="59.5" width="21" height="21" />
      <text className="hg-s" x="136" y="106" textAnchor="middle">
        ORBS
      </text>
      {venues.map((v) => (
        <g key={v.y} className="hg-v">
          <rect x="192" y={v.y} width="80" height="20" />
          <circle cx="203" cy={v.y + 10} r="3" />
          <rect className="sk" x="212" y={v.y + 8} width={v.w} height="4" />
        </g>
      ))}
    </svg>
  )
}

/** The "No engine to build" card's book: price, size, depth, animation offset. */
const BOOK_ASKS: [string, string, number, string][] = [
  ['64,236.0', '0.42', 0.34, '-.4s'],
  ['64,231.5', '1.18', 0.58, '-1.6s'],
  ['64,227.0', '0.86', 0.46, '-2.3s'],
  ['64,222.5', '2.04', 0.8, '-.9s'],
]
const BOOK_BIDS: [string, string, number, string][] = [
  ['64,214.0', '1.76', 0.72, '-1.2s'],
  ['64,209.5', '0.97', 0.5, '-2.8s'],
  ['64,205.0', '2.31', 0.9, '-.2s'],
  ['64,200.5', '0.58', 0.38, '-1.9s'],
]
