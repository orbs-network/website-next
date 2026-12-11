import Link from 'next/link'
import { getTranslations } from 'next-intl/server'
import type { CSSProperties, ReactNode } from 'react'
import { formatStake } from '@/app/lib/network-stats/format'
import { docsUrl } from '@/app/lib/site'
import { localeHref } from '@/i18n/availability'
import type { Locale } from '@/i18n/locales'
import { richTags, textTags } from '@/i18n/rebuild/rich'
import { textLang } from '@/i18n/script'
import { AgenticMark, Icon, type IconName } from '../line-icons'
import { LiveStat } from '../live-stat'
import type { StringProps } from '../string-props'
import { SwipeRow } from '../swipe-row'
import { AgenticTerminal } from './agentic-terminal'
import {
  AutoLimitArt,
  AutoSwapArt,
  SecureSwapArt,
  TwapArt,
  VerifyDiagram,
  type VerifyLabels,
} from './agentic-illustrations'
import {
  AGENTIC_CHAINS,
  AGENTIC_DOCS,
  AGENTIC_ROUTES,
  AGENTIC_VENUES,
  GUARDIANS_FALLBACK,
  SKILL_GITHUB,
  STAKE_FALLBACK,
  TOOL_WHO,
} from './agentic-model'
import { VerifyWalk } from './verify-walk'
import './agentic.css'

const EXTERNAL = { target: '_blank', rel: 'noopener' } as const

const BOTTLENECK: readonly { id: string; icon: IconName }[] = [
  { id: 'safety', icon: 'shield' },
  { id: 'quality', icon: 'swap' },
  { id: 'reliability', icon: 'bolt' },
]

/** "Start trading in five minutes": the three ways in, all in the docs. */
const START: readonly {
  id: string
  icon: IconName
  docs: keyof typeof AGENTIC_DOCS
  /** `docs`: the shared "Docs" word; otherwise this page's kicker key. */
  kicker: string
  /** The link's address line: a catalog key, or a literal (a skill name, a host). */
  url?: string
  literalUrl: string
}[] = [
  { id: 'docs', icon: 'book', docs: 'ai', kicker: 'docs', url: 'start.docs.url', literalUrl: '' },
  { id: 'skill', icon: 'ai', docs: 'skill', kicker: 'start.skill.kicker', literalUrl: 'spot-advanced-swap-orders' },
  { id: 'mcp', icon: 'code', docs: 'mcp', kicker: 'start.mcp.kicker', literalUrl: 'agents-sink.orbs.network/mcp' },
]

const HEX = 'M14 1 L26.5 8 L26.5 22 L14 29 L1.5 22 L1.5 8 Z'

/**
 * The rebuilt Agentic page (SPEC RB-09) for `/agentic/`, `/ko/agentic/` and
 * `/jp/agentic/`: one composition, all copy from the rebuild catalog
 * (`rb.agentic`, plus `rb.common` for the shared words, the step bar, the
 * swipe cue and the terminal's paused label).
 *
 * A server component. The moving parts are client islands over
 * server-rendered markup: the hero's coding-agent session
 * (`AgenticTerminal`, which pauses under the pointer), the verification steps
 * that walk with the scroll and drive the diagram (`VerifyWalk`), the
 * oracle's turning orb (`VerifyOrb`), the swipe cues under the card rows
 * (`SwipeRow`) and the live staking figures (`LiveStat`).
 *
 * Layout is agentic.css, transcribed from the reference. It relies on this
 * element sitting directly in `<main>` and on the sections being its direct
 * children, as they are in the reference.
 */
export async function RebuildAgentic({ locale }: { locale: Locale }) {
  const t = await getTranslations({ locale, namespace: 'rb.agentic' })
  const common = await getTranslations({ locale, namespace: 'rb.common' })
  const text = (key: string) => t.markup(key, textTags(locale, 'agentic', key))
  const rich = (key: string): ReactNode => t.rich(key, richTags(locale, 'agentic', key))
  /** The language of one string, when it differs from the page's (#103). */
  const lang = (key: string) => textLang(text(key), locale)
  const s = (key: string): StringProps => ({ lang: lang(key), children: rich(key) })
  /** A name, path or command: not catalog copy, the same in every language. */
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

  const getStarted = (className: string) => (
    <Link className={className} href={route(AGENTIC_ROUTES.skill)} lang={lang('hero.getStarted')}>
      {rich('hero.getStarted')} <Icon name="arrow" />
    </Link>
  )

  const eyebrow = text('hero.eyebrow')
  const terminalLabel = text('terminal.label')
  const paused = commonText('css.paused')
  const swipe = commonText('script.swipe')
  /** A tool call in the session: the tool's name and argument are code, the same in every language. */
  const call = (tool: string, arg: ReactNode) => (
    <div className="cc-l">
      <i className="cc-d" />
      <b>{tool}</b>({arg})
    </div>
  )
  const result = (key: string) => (
    <div className="cc-r" lang={lang(key)}>
      <span className="cc-k">└</span>
      {rich(key)}
    </div>
  )

  const diagramLabels: VerifyLabels = {
    agent: s('label.agent'),
    tool: literal('ORBS AGENTIC TOOL'),
    oracle: s('verify.diagram.oracle'),
    contracts: s('verify.diagram.contracts'),
    decides: s('verify.diagram.decides'),
    submits: s('verify.diagram.submits'),
    checks: s('verify.diagram.checks'),
    enforces: s('verify.diagram.enforces'),
  }

  return (
    <div className="rb rb-agentic">
      <section className="hero band-dark dots ip-hero wide">
        <div className="rb-wrap hero-grid">
          <div>
            <nav className="breadcrumb" aria-label={text('hero.breadcrumbLabel')} lang={lang('hero.breadcrumbLabel')}>
              <Link href={route(AGENTIC_ROUTES.home)} {...s('hero.breadcrumbHome')} />
              <span aria-hidden="true">/</span>
              <span {...literal('Orbs Agentic')} />
            </nav>
            {/* The mark sits inside the catalog's brackets: "[" mark "Orbs Agentic · Beta ]". */}
            <span className="eyebrow pm-label accent" lang={textLang(eyebrow, locale)}>
              [<AgenticMark />
              {eyebrow.replace(/^\[\s*/, '')}
            </span>
            <h1 {...s('hero.title')} />
            <p className="lead" {...s('hero.lead')} />
            <div className="cta-row">
              {getStarted('btn btn-primary')}
              <a className="x-link link-quiet" href={SKILL_GITHUB} {...EXTERNAL} {...s('hero.skillOnGithub')} />
            </div>
          </div>
          <div>
            <AgenticTerminal label={terminalLabel} lang={textLang(terminalLabel, locale)}>
              <div className="tb cc-tb" aria-hidden="true">
                <i />
                <i />
                <i />
                <span lang={textLang('~/trading-agent', locale)}>
                  <b className="cc-star">✻</b> ~/trading-agent
                </span>
                {/* The paused label is the reference's CSS string, drawn by `::after` from this attribute. */}
                <em data-paused={paused.text} {...s('terminal.example')} />
              </div>
              <div className="cc-body" aria-hidden="true">
                <div className="cc-s cc-u">
                  <span className="cc-p">❯</span>
                  <span className="cc-type" {...s('terminal.prompt')} />
                </div>
                <div className="cc-s cc-a cc-opt" lang={lang('terminal.plan')}>
                  <i className="cc-d" />
                  {rich('terminal.plan')}
                </div>
                <div className="cc-s cc-t">
                  {call('Read', 'skills/spot-advanced-swap-orders/SKILL.md')}
                  {result('terminal.readSkill')}
                </div>
                <div className="cc-s cc-t">
                  {call('Read', 'references/params.md')}
                  {result('terminal.readParams')}
                </div>
                <div className="cc-s cc-a" lang={lang('terminal.supported')}>
                  <i className="cc-d" />
                  {rich('terminal.supported')}
                  <div className="cc-kv">
                    <span {...literal('slices')} />
                    <span {...s('terminal.slices')} />
                    <span className="cc-opt" {...literal('epoch')} />
                    <span className="cc-opt" {...s('terminal.epoch')} />
                    <span {...literal('limit')} />
                    <span {...s('terminal.limit')} />
                    <span className="cc-opt" {...literal('adapter')} />
                    <span className="cc-opt" {...s('terminal.adapter')} />
                  </div>
                </div>
                <div className="cc-s cc-t cc-opt">
                  {call('Write', 'order/typed-data.json')}
                  {result('terminal.filled')}
                </div>
                <div className="cc-s cc-a cc-ask" lang={lang('terminal.approve')}>
                  <i className="cc-d" />
                  {rich('terminal.approve')}
                  <div className="cc-wal">
                    <span className="cc-wl" {...s('terminal.wallet')} />
                    <span className="cc-ok" {...s('terminal.approved')} />
                    <span className="cc-ok" {...s('terminal.signed')} />
                  </div>
                </div>
                <div className="cc-s cc-t">
                  {call(
                    'Bash',
                    <>
                      curl -X POST https://agents-sink.orbs.network/orders/new
                      <span className="cc-opt"> -d @relay-payload.json</span>
                    </>
                  )}
                  <div className="cc-r">
                    <span className="cc-k">└</span>
                    <span {...literal('orderHash 0x9f2c...7d41')} />
                  </div>
                </div>
                <div className="cc-s cc-t">
                  {call('Bash', 'curl "https://agents-sink.orbs.network/orders?hash=0x9f2c...7d41"')}
                  {result('terminal.status')}
                </div>
                <div className="cc-s cc-a cc-fin" lang={lang('terminal.live')}>
                  <i className="cc-d" />
                  {rich('terminal.live')}
                </div>
                <div className="cc-in">
                  <span className="cc-p">❯</span>
                  <span className="cc-caret" />
                </div>
              </div>
            </AgenticTerminal>
            <p className="ip-cap" {...s('terminal.caption')} />
          </div>
        </div>
      </section>

      <section className="section">
        <div className="rb-wrap">
          <div className="section-head">
            <span className="eyebrow accent" {...s('bottleneck.eyebrow')} />
            <h2 {...s('bottleneck.title')} />
            <p className="lead" {...s('bottleneck.lead')} />
            <p className="ip-kicker r7-kick" {...s('bottleneck.kicker')} />
          </div>
          <SwipeRow kind="r16b" className="grid g3 r10-hexrows" swipeLabel={swipe.text} swipeLang={swipe.lang}>
            {BOTTLENECK.map((card, i) => (
              <div key={card.id} className="card">
                <span className="r10-hx" aria-hidden="true">
                  <svg viewBox="0 0 28 30">
                    <path d={HEX} />
                  </svg>
                  {String(i + 1).padStart(2, '0')}
                </span>
                <span className="icon-box r10-ib">
                  <Icon name={card.icon} />
                </span>
                <h3 {...s(`bottleneck.${card.id}.title`)} />
                <p {...s(`bottleneck.${card.id}.body`)} />
              </div>
            ))}
          </SwipeRow>
        </div>
      </section>

      <section className="section line-top">
        <div className="rb-wrap">
          <div className="split-head">
            <div className="section-head">
              <span className="eyebrow accent" {...s('tools.eyebrow')} />
              <h2 {...s('tools.title')} />
              <p className="lead" {...s('tools.lead')} />
            </div>
          </div>
          <SwipeRow kind="r16b" className="ip-tools r15-row" swipeLabel={swipe.text} swipeLang={swipe.lang}>
            <div>
              <div className="r15-ill" aria-hidden="true">
                <AutoSwapArt route={s('tools.autoSwap.route')} guard={s('tools.autoSwap.guard')} />
              </div>
              <code>autoswap</code>
              <h4 {...s('tools.autoSwap.title')} />
              <p {...s('tools.autoSwap.body')} />
              <span className="tg" {...s('tools.autoSwap.tag')} />
            </div>
            <div>
              <div className="r15-ill" aria-hidden="true">
                <AutoLimitArt target={s('tools.autoLimit.target')} filled={s('tools.autoLimit.filled')} />
              </div>
              <code>autolimit</code>
              <h4 {...s('tools.autoLimit.title')} />
              <p {...s('tools.autoLimit.body')} />
              <span className="tg" {...s('tools.autoLimit.tag')} />
            </div>
            <div>
              <div className="r15-ill" aria-hidden="true">
                <SecureSwapArt
                  agent={s('label.agent')}
                  oracle={s('tools.secureSwap.oracle')}
                  swap={s('tools.secureSwap.swap')}
                  cosigned={s('tools.secureSwap.cosigned')}
                />
              </div>
              <code>secureswap</code>
              <h4 {...s('tools.secureSwap.title')} />
              <p {...s('tools.secureSwap.body')} />
              <span className="tg" {...s('tools.secureSwap.tag')} />
            </div>
            <div>
              <div className="r15-ill" aria-hidden="true">
                <TwapArt label={s('tools.twap.label')} slices={[1, 2, 3, 4].map((n) => s(`tools.twap.slice${n}`))} />
              </div>
              <code>twap</code>
              <h4 {...literal('TWAP')} />
              <p {...s('tools.twap.body')} />
              <span className="tg" {...s('tools.twap.tag')} />
            </div>
          </SwipeRow>
        </div>
      </section>

      <section className="section band-dark">
        <div className="rb-wrap">
          <div className="section-head">
            <span className="eyebrow pink" {...s('verify.eyebrow')} />
            <h2 {...s('verify.title')} />
            <p className="lead" {...s('verify.lead')} />
          </div>
          <VerifyWalk
            steps={[
              { who: s('verify.agent.who'), title: s('verify.agent.title'), body: s('verify.agent.body') },
              {
                who: literal(locale === 'ko' ? TOOL_WHO.ko : TOOL_WHO.en),
                title: s('verify.tool.title'),
                body: s('verify.tool.body'),
              },
              { who: s('verify.oracle.who'), title: s('verify.oracle.title'), body: s('verify.oracle.body') },
              {
                who: s('verify.contracts.who'),
                title: s('verify.contracts.title'),
                body: s('verify.contracts.body'),
              },
            ]}
            prev={commonText('script.previousStep')}
            next={commonText('script.nextStep')}
          >
            <VerifyDiagram diagram="wide" labels={diagramLabels} />
            <VerifyDiagram diagram="tall" labels={diagramLabels} />
          </VerifyWalk>
        </div>
      </section>

      <section className="section">
        <div className="rb-wrap">
          <div className="split-head">
            <div className="section-head">
              <span className="eyebrow" {...s('chains.eyebrow')} />
              <h2 {...s('chains.title')} />
            </div>
            <a className="x-link link-arrow" href={docsUrl(AGENTIC_DOCS.ai)} {...EXTERNAL} {...s('chains.docs')} />
          </div>
          <div className="chains">
            {AGENTIC_CHAINS.map((c) => (
              <span key={c.name} className="chain" lang={textLang(c.name, locale)}>
                {/* eslint-disable-next-line @next/next/no-img-element -- small decorative icon; the name follows as text */}
                <img className="ci mono" src={c.src} alt="" />
                {c.name}
              </span>
            ))}
          </div>
        </div>
      </section>

      <section className="section line-top">
        <div className="rb-wrap two-col" style={{ alignItems: 'start' }}>
          <div>
            <span className="eyebrow" {...s('network.eyebrow')} />
            <h2 {...s('network.title')} />
            <p className="lead" style={{ marginTop: '20px' }} {...s('network.lead')} />
            <div className="ip-words lg-row" style={{ marginTop: '26px' }}>
              {AGENTIC_VENUES.map((v) => (
                <span
                  key={v.name}
                  className="wordmark lg"
                  role="img"
                  aria-label={v.name}
                  lang={textLang(v.name, locale)}
                  style={{ '--h': `${v.height}px` } as CSSProperties}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element -- wordmark; next/image would not optimise the SVGs */}
                  <img className="thm-l" src={v.light} alt="" loading="lazy" />
                  {/* eslint-disable-next-line @next/next/no-img-element -- the same wordmark for the dark theme */}
                  <img className="thm-d" src={v.dark} alt="" loading="lazy" />
                </span>
              ))}
            </div>
          </div>
          <div className="ip-stats" style={{ '--n': 3 } as CSSProperties}>
            <div>
              <span className="fig">
                <LiveStat kind="total" locale={locale}>
                  {formatStake(STAKE_FALLBACK, locale)}
                </LiveStat>
              </span>
              <div className="lbl" {...s('network.staked')} />
            </div>
            <div>
              <span className="fig">
                <LiveStat kind="committee" locale={locale}>
                  {GUARDIANS_FALLBACK}
                </LiveStat>
              </span>
              <div className="lbl" {...s('network.guardians')} />
            </div>
            <div>
              <span className="fig">2019</span>
              <div className="lbl" {...s('network.mainnet')} />
            </div>
          </div>
        </div>
      </section>

      <section className="section line-top">
        <div className="rb-wrap">
          <div className="section-head">
            <span className="eyebrow accent" {...s('start.eyebrow')} />
            <h2 {...s('start.title')} />
          </div>
          <div className="ip-links">
            {START.map((link) => {
              const kicker = link.kicker === 'docs' ? commonS('nav.docs') : s(link.kicker)
              return (
                <a key={link.id} href={docsUrl(AGENTIC_DOCS[link.docs])} {...EXTERNAL}>
                  <span className="k" lang={kicker.lang}>
                    <Icon name={link.icon} /> {kicker.children}
                  </span>
                  <h3 {...s(`start.${link.id}.title`)} />
                  <p {...s(`start.${link.id}.body`)} />
                  <span className="u" {...(link.url ? s(link.url) : literal(link.literalUrl))} />
                  <span className="go" aria-hidden="true">
                    ↗
                  </span>
                </a>
              )
            })}
          </div>
          <p className="ip-disclaimer" {...s('start.disclaimer')} />
        </div>
      </section>

      <section className="section closing">
        <div className="glow" />
        <div className="rb-wrap">
          <h2 {...s('closing.title')} />
          <p className="lead" {...s('closing.lead')} />
          <div className="cta-row">
            {getStarted('btn btn-primary')}
            <Link className="btn btn-ghost" href={route(AGENTIC_ROUTES.contact)} {...s('closing.talk')} />
          </div>
        </div>
      </section>
    </div>
  )
}
