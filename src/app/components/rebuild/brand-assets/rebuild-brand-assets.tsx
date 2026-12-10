/* eslint-disable @next/next/no-img-element -- the logos are SVG downloads shown as published; next/image does not optimise SVG. */

import Link from 'next/link'
import { getTranslations } from 'next-intl/server'
import type { CSSProperties, ReactNode } from 'react'
import { dmMono } from '@/app/lib/rebuild-fonts'
import { localeHref } from '@/i18n/availability'
import type { Locale } from '@/i18n/locales'
import { richTags, textTags } from '@/i18n/rebuild/rich'
import { textLang } from '@/i18n/script'
import type { StringProps } from '../string-props'
import { AccCarousel } from './acc-carousel'
import { CopyIcon, RailIcon, RightArrow } from './brand-icons'
import {
  brandFile,
  CORE_SWATCHES,
  GRADIENTS,
  PRIMARY_SWATCHES,
  PRODUCTS,
  SECONDARY_SWATCHES,
  type SectionId,
  type Swatch,
} from './brand-model'
import { BrandRoot, type Words } from './brand-root'
import { LogoPicker } from './logo-picker'
import { OffScreenDiv } from './off-screen'
import { Orbit } from './orbit'
import './brand-assets.css'

const NS = 'brand-assets'

const vars = (v: Record<string, string>) => v as CSSProperties

/** The weight rows' samples, as the reference sets them inline. */
const SAMPLE: CSSProperties = { textTransform: 'none', color: 'var(--fg)' }
const MONO_SAMPLE: CSSProperties = {
  ...SAMPLE,
  fontFamily: 'var(--rb-font-dm-mono), monospace',
  letterSpacing: 0,
}

/** The eight clearspace markers round a logo. */
const MARKERS = ['tl', 'tr', 'bl', 'br', 't', 'b', 'l', 'r'] as const

/**
 * The rebuilt Brand assets page (SPEC RB-18), in English, Korean and Japanese:
 * the logo library, clearspace, do and don't, colour, type, messaging, visual
 * language, product icons and the terms of use, with a contents rail.
 *
 * Transcribed from the reference, which renders the page in a shadow root;
 * here it is ordinary markup under `.rb-bk` (brand-assets.css). Copy is the
 * rebuild catalog's (`rb.brand-assets`, plus `rb.common` for the toasts and
 * the strings the page shares with the nav). Names, hex codes and type
 * specimens are the reference's literals, the same in every language.
 *
 * Server-rendered; the interactive parts are the logo picker, the colour
 * scroller and the orbit, and everything else a click does is handled once in
 * `BrandRoot`.
 */
export async function RebuildBrandAssets({ locale }: { locale: Locale }) {
  const t = await getTranslations({ locale, namespace: `rb.${NS}` })
  const common = await getTranslations({ locale, namespace: 'rb.common' })
  const text = (key: string) => t.markup(key, textTags(locale, NS, key))
  const rich = (key: string): ReactNode => t.rich(key, richTags(locale, NS, key))
  const lang = (key: string) => textLang(text(key), locale)
  const s = (key: string): StringProps => ({ lang: lang(key), children: rich(key) })
  const words = (key: string): Words => ({ text: text(key), lang: lang(key) })
  const commonWords = (key: string): Words => {
    const value = common.markup(key, textTags(locale, 'common', key))
    return { text: value, lang: textLang(value, locale) }
  }
  const commonS = (key: string): StringProps => {
    const { text: value, lang: l } = commonWords(key)
    return { lang: l, children: value }
  }
  /** A literal the reference keeps in English (a name, a specimen) in every language. */
  const lit = (value: string): StringProps => ({ lang: textLang(value, locale), children: value })
  /** The language for an element inside one whose language differs from its own. */
  const within = (inner: Words, outer: Words) => inner.lang ?? (outer.lang ? locale : undefined)

  const hexCopied = common.markup('script.hexCopied', {
    ...textTags(locale, 'common', 'script.hexCopied'),
    hex: '{hex}',
  })
  const copiedSuffix = commonWords('css.copiedSuffix').text
  const svgCopied = commonWords('script.svgCopied')
  const copyFailed = commonWords('script.copyFailed')

  const head = (id: string, extra?: ReactNode) => (
    <div className="sec-h">
      <div>
        <div className="lbl" {...s(`${id}.label`)} />
        <h2 {...s(`${id}.title`)} />
      </div>
      {extra}
    </div>
  )

  const swatch = ({ id, hex }: Swatch) => {
    const name = words(`colour.swatches.${id}.name`)
    const copy = words(`colour.swatches.${id}.copy`)
    return (
      <button key={id} type="button" className="sw" data-hex={hex} aria-label={copy.text} lang={copy.lang}>
        <span
          className="c"
          style={id === 'light' ? { background: hex, borderBottom: '1px solid var(--line)' } : { background: hex }}
        />
        <span className="t">
          <span className="tn">
            <b lang={within(name, copy)}>{name.text}</b>
            <em data-copied={copiedSuffix}>{hex}</em>
          </span>
          <CopyIcon />
        </span>
      </button>
    )
  }

  const messageRow = (key: string, size: 'big' | 'body', copy = true) => (
    <div className="mrow">
      <h4 {...s(`messaging.${key}.title`)} />
      <div className={size} {...s(`messaging.${key}.text`)} />
      {copy ? (
        <button
          type="button"
          className="btn sm copy"
          data-copy={text(`messaging.${key}.text`)}
          {...s('messaging.copy')}
        />
      ) : (
        <span />
      )}
    </div>
  )

  const vals = (items: { name: StringProps; text: StringProps }[], boxed = false) => (
    <div className="vals">
      {items.map(({ name, text: body }, i) =>
        boxed ? (
          <div key={i}>
            <div className="vt">
              <h5 {...name} />
              <p {...body} />
            </div>
          </div>
        ) : (
          <div key={i}>
            <h5 {...name} />
            <p {...body} />
          </div>
        )
      )}
    </div>
  )

  const toc: [SectionId, StringProps][] = [
    ['logo', s('toc.logo')],
    ['clearspace', s('toc.clearspace')],
    ['usage', s('toc.usage')],
    ['colour', s('logo.color')],
    ['type', s('toc.typography')],
    ['messaging', s('toc.messaging')],
    ['visual', s('toc.visual')],
    ['products', commonS('nav.products')],
    ['permission', s('toc.permission')],
  ]

  const svgLang = textLang('SVG', locale)
  const rail = (dir: 'hide' | 'show') => words(dir === 'hide' ? 'rail.hide' : 'rail.show')
  const hide = rail('hide')
  const show = rail('show')

  return (
    <BrandRoot
      className={`rb-bk ${dmMono.variable}`}
      messages={{
        copied: commonWords('script.copied'),
        selectToCopy: commonWords('script.selectToCopy'),
        hexCopied: { text: hexCopied, lang: textLang(hexCopied, locale) },
        gradientCopied: commonWords('script.gradientCopied'),
        copyFailed,
        svgCopied,
        linkCopied: commonWords('script.linkCopied'),
        shareTitle: commonWords('script.brandShareTitle'),
      }}
    >
      <div id="top">
        <div className="hero">
          <div className="dotfield" />
          <div className="wrap">
            <div>
              <div className="eyebrow" style={{ color: 'var(--indigo)' }} {...lit('[ Orbs ]')} />
              <h1 {...s('hero.title')} />
              <p {...s('hero.lead')} />
            </div>
            <div className="art">
              <Orbit label={words('hero.orbitLabel')} />
            </div>
          </div>
        </div>

        <div className="wrap layout">
          <div className="main">
            <section id="logo">
              <div className="wrap">
                {head('logo')}
                <LogoPicker
                  words={{
                    layout: words('logo.layout'),
                    background: words('logo.background'),
                    color: words('logo.color'),
                    horizontal: words('logo.horizontal'),
                    stacked: words('logo.stacked'),
                    mark: words('logo.mark'),
                    light: words('logo.light'),
                    dark: words('logo.dark'),
                    mono: words('logo.mono'),
                    copySvg: words('logo.copySvg'),
                    downloadAll: words('logo.downloadAll'),
                    previewAlt: words('logo.previewAlt'),
                    svgCopied,
                    copyFailed,
                    svgLang,
                  }}
                />
              </div>
            </section>

            <section id="clearspace">
              <div className="wrap">
                {head('clearspace')}
                <div className="card xdef">
                  <div className="xd-fig">
                    <div className="xd-mark">
                      {[0, 1, 2, 3, 4].map((i) => (
                        <i key={i} className={`gl g${i}`} />
                      ))}
                      <img
                        src={brandFile('orbs-mark-black.svg')}
                        alt=""
                        style={{ height: 176, width: 'auto', position: 'relative' }}
                      />
                      <div className="xd-br">
                        <b className="hl">x</b>
                        <b>x</b>
                        <b>x</b>
                        <b>x</b>
                      </div>
                      <span className="xd-lab" {...s('clearspace.markHeight')} />
                    </div>
                  </div>
                  <div className="xd-txt">
                    <h4 {...s('clearspace.xTitle')} />
                    <p {...s('clearspace.xSplit')} />
                    <p {...s('clearspace.xMargin')} />
                    <div className="xd-eq">
                      <span className="xsq">x</span>
                      <span>=</span>
                      <span className="frac" {...s('clearspace.xFraction')} />
                    </div>
                  </div>
                </div>
                <div className="panel">
                  {(
                    [
                      ['logo.horizontal', 'orbs-logo-horizontal-black.svg', 230],
                      ['logo.stacked', 'orbs-logo-stacked-black.svg', 144],
                      ['logo.mark', 'orbs-mark-black.svg', 71],
                    ] as const
                  ).map(([cap, file, width]) => (
                    <div key={cap}>
                      <span className="cap" {...s(cap)} />
                      <div className="cs" style={vars({ '--x': '17px' })}>
                        <div className="in">
                          <img src={brandFile(file)} width={width} alt="" />
                        </div>
                        {MARKERS.map((m) => (
                          <i key={m} className={`xs ${m}`}>
                            x
                          </i>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
                <div className="panel">
                  {(
                    [
                      ['clearspace.minHorizontal', 'orbs-logo-horizontal-black.svg', 180],
                      ['clearspace.minStacked', 'orbs-logo-stacked-black.svg', 111],
                      ['clearspace.minMark', 'orbs-mark-black.svg', 56],
                    ] as const
                  ).map(([cap, file, width]) => (
                    <div key={cap}>
                      <span className="cap" {...s(cap)} />
                      <img src={brandFile(file)} width={width} alt="" />
                      <div className="dim" style={{ width }}>
                        <span {...lit(`${width} px`)} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </section>

            <section id="usage">
              <div className="wrap">
                {head('usage')}
                <div className="dd-h" style={{ marginTop: 0 }}>
                  <h3 {...s('usage.do')} />
                </div>
                <div className="dd" style={{ gridTemplateColumns: 'repeat(3,1fr)' }}>
                  {(
                    [
                      ['files', '', 'orbs-logo-horizontal-color-light.svg', 150],
                      ['version', ' dk', 'orbs-logo-horizontal-color-dark.svg', 150],
                      ['scale', '', 'orbs-logo-stacked-color-light.svg', 96],
                    ] as const
                  ).map(([key, dk, file, width]) => (
                    <div key={key} className="d ok">
                      <div className={`demo${dk}`}>
                        <span className="mk" aria-hidden="true">
                          ✓
                        </span>
                        <img src={brandFile(file)} width={width} alt="" />
                      </div>
                      <div className="txt" {...s(`usage.doItems.${key}`)} />
                    </div>
                  ))}
                </div>

                <div className="dd-h">
                  <h3 {...s('usage.dont')} />
                </div>
                <div className="dd" style={{ gridTemplateColumns: 'repeat(3,1fr)' }}>
                  {(
                    [
                      ['stretch', 'orbs-logo-horizontal-black.svg', 120, { transform: 'scaleX(1.4) skewX(-8deg)' }],
                      ['rotate', 'orbs-logo-horizontal-black.svg', 130, { transform: 'rotate(-14deg)' }],
                      [
                        'recolor',
                        'orbs-logo-horizontal-color-light.svg',
                        130,
                        { filter: 'hue-rotate(150deg) saturate(3)' },
                      ],
                      [
                        'effects',
                        'orbs-logo-horizontal-color-light.svg',
                        130,
                        { filter: 'drop-shadow(4px 6px 3px rgba(0,0,0,.5)) drop-shadow(0 0 8px #7a89e9)' },
                      ],
                    ] as const
                  ).map(([key, file, width, style]) => (
                    <div key={key} className="d bad">
                      <div className="demo">
                        <span className="mk" aria-hidden="true">
                          ✕
                        </span>
                        <img src={brandFile(file)} width={width} style={style} alt="" />
                      </div>
                      <div className="txt" {...s(`usage.dontItems.${key}`)} />
                    </div>
                  ))}
                  <div className="d bad">
                    <div className="demo">
                      <span className="mk" aria-hidden="true">
                        ✕
                      </span>
                      <span className="shape">
                        <img src={brandFile('orbs-logo-horizontal-white.svg')} width={100} alt="" />
                      </span>
                    </div>
                    <div className="txt" {...s('usage.dontItems.shape')} />
                  </div>
                  <div className="d bad">
                    <div className="demo">
                      <span className="mk" aria-hidden="true">
                        ✕
                      </span>
                      <span className="sw-t" aria-hidden="true">
                        <span className="fake">ORBS</span>
                        <img src={brandFile('orbs-mark-black.svg')} width={42} alt="" />
                      </span>
                    </div>
                    <div className="txt" {...s('usage.dontItems.retype')} />
                  </div>
                </div>
              </div>
            </section>

            <section id="colour">
              <div className="wrap">
                {head('colour')}
                <div className="core">{CORE_SWATCHES.map(swatch)}</div>
                <AccCarousel label={{ text: 'Show secondary colors', lang: textLang('Show secondary colors', locale) }}>
                  <div>
                    <h3 className="s sub-h" {...s('colour.primary')} />
                    <div className="big3">{PRIMARY_SWATCHES.map(swatch)}</div>
                  </div>
                  <div>
                    <h3 className="s sub-h" {...s('colour.secondary')} />
                    <div className="small3">{SECONDARY_SWATCHES.map(swatch)}</div>
                  </div>
                </AccCarousel>
                <h3 className="s sub-h" {...s('colour.gradients.title')} />
                <OffScreenDiv className="gg">
                  {GRADIENTS.map(({ id, css }) => {
                    const title = words('colour.gradients.copyTitle')
                    const name = words(`colour.gradients.items.${id}`)
                    return (
                      <button key={id} type="button" className="gi" data-css={css} title={title.text} lang={title.lang}>
                        <i style={vars({ '--g': css })} />
                        <span lang={within(name, title)}>{name.text}</span>
                      </button>
                    )
                  })}
                </OffScreenDiv>
                <p className="gnote" {...s('colour.gradients.note')} />
              </div>
            </section>

            <section id="type">
              <div className="wrap">
                <div className="sec-h">
                  <div>
                    <div className="lbl" {...s('type.label')} />
                    <h2 {...lit('Montserrat')} />
                  </div>
                </div>
                <h3 className="s sub-h" {...s('type.primary')} />
                <div className="tsp">
                  <div className="card aa">
                    <div className="big" {...lit('Aa')} />
                    <small {...s('type.glyphs')} />
                  </div>
                  <div className="card wts">
                    <div>
                      <span
                        style={{ ...SAMPLE, fontSize: 34, fontWeight: 200, letterSpacing: '-.01em' }}
                        {...s('type.weights.lightSample')}
                      />
                      <span {...s('type.weights.light')} />
                    </div>
                    <div>
                      <span style={{ ...SAMPLE, fontSize: 24, fontWeight: 400 }} {...s('type.weights.regularSample')} />
                      <span {...s('type.weights.regular')} />
                    </div>
                    <div>
                      <span style={{ ...SAMPLE, fontSize: 20, fontWeight: 500 }} {...lit('Medium')} />
                      <span {...lit('Medium 500')} />
                    </div>
                    <div>
                      <span
                        style={{ ...SAMPLE, fontSize: 20, fontWeight: 600 }}
                        {...s('type.weights.semiboldSample')}
                      />
                      <span {...s('type.weights.semibold')} />
                    </div>
                    <div>
                      <span style={{ ...SAMPLE, fontSize: 20, fontWeight: 700 }} {...s('type.weights.boldSample')} />
                      <span {...s('type.weights.bold')} />
                    </div>
                    <div>
                      <a
                        className="x-link btn sm"
                        href="https://fonts.google.com/specimen/Montserrat"
                        target="_blank"
                        rel="noopener"
                        {...s('type.getMontserrat')}
                      />
                    </div>
                  </div>
                </div>
                <h3 className="s sub-h sec-type" {...s('type.secondary')} />
                <div className="tsp tsp2">
                  <div className="card aa mono">
                    <div className="big" {...lit('Aa')} />
                    <small {...s('type.monoGlyphs')} />
                  </div>
                  <div className="card wts mono">
                    <div>
                      <span style={{ ...MONO_SAMPLE, fontSize: 26, fontWeight: 300 }} {...s('type.monoSample')} />
                      <span {...s('type.weights.monoLight')} />
                    </div>
                    <div>
                      <span style={{ ...MONO_SAMPLE, fontSize: 22, fontWeight: 400 }} {...s('type.monoSample')} />
                      <span {...s('type.weights.regular')} />
                    </div>
                    <div>
                      <span style={{ ...MONO_SAMPLE, fontSize: 22, fontWeight: 500 }} {...s('type.monoSample')} />
                      <span {...lit('Medium 500')} />
                    </div>
                    <div className="note" {...s('type.monoNote')} />
                    <div>
                      <a
                        className="x-link btn sm"
                        href="https://fonts.google.com/specimen/DM+Mono"
                        target="_blank"
                        rel="noopener"
                        {...s('type.getDmMono')}
                      />
                    </div>
                  </div>
                </div>
              </div>
            </section>

            <section id="messaging">
              <div className="wrap">
                {head('messaging')}
                <div className="msg">
                  {messageRow('slogan', 'big')}
                  {messageRow('mission', 'big')}
                  {messageRow('supporting', 'body')}
                  {messageRow('boilerplate', 'body')}
                  <div className="mrow">
                    <h4 {...commonS('nav.products')} />
                    {vals([
                      { name: lit('dPERPS'), text: s('messaging.products.perps') },
                      { name: lit('dSPOT'), text: s('messaging.products.spot') },
                      { name: lit('Execution Services'), text: s('messaging.products.execution') },
                    ])}
                    <span />
                  </div>
                  <div className="mrow">
                    <h4 {...s('messaging.audience.title')} />
                    {vals([
                      { name: commonS('nav.builders'), text: s('messaging.audience.builders') },
                      {
                        name: s('messaging.audience.institutions.name'),
                        text: s('messaging.audience.institutions.text'),
                      },
                      { name: s('messaging.audience.agents.name'), text: s('messaging.audience.agents.text') },
                    ])}
                    <span />
                  </div>
                  {messageRow('why', 'body', false)}
                  <div className="mrow">
                    <h4 {...s('messaging.values.title')} />
                    {vals(
                      (['precise', 'assured', 'plain'] as const).map((v) => ({
                        name: s(`messaging.values.${v}.name`),
                        text: s(`messaging.values.${v}.text`),
                      })),
                      true
                    )}
                    <span />
                  </div>
                  <div className="mrow">
                    <h4 {...s('messaging.words.title')} />
                    <div className="words">
                      <div className="y" {...s('messaging.words.say')} />
                      <div className="n" {...s('messaging.words.avoid')} />
                    </div>
                    <span />
                  </div>
                </div>
              </div>
            </section>

            <section id="visual">
              <div className="wrap">
                {head('visual', <p {...s('visual.lead')} />)}
                <div className="panel">
                  {(
                    [
                      ['sphere', 'orbs-mark-color.svg', 96],
                      ['direction', 'dspot-icon.svg', 80],
                      ['movement', 'dperps-icon.svg', 68],
                    ] as const
                  ).map(([key, file, width]) => (
                    <div key={key}>
                      <span className="cap" {...s(`visual.${key}.name`)} />
                      <span className="pimg">
                        <img src={brandFile(file)} width={width} alt="" />
                      </span>
                      <small className="pcap" {...s(`visual.${key}.caption`)} />
                    </div>
                  ))}
                </div>
              </div>
            </section>

            <section id="products">
              <div className="wrap">
                {head('products')}
                <div className="g2">
                  {PRODUCTS.map((p) => (
                    <div key={p.id} className="card prod">
                      <div className="plogo-wrap">
                        <img className="plogo lt" src={p.logo} alt={p.name} lang={textLang(p.name, locale)} />
                        <img className="plogo dkm" src={p.logoWhite} alt={p.name} lang={textLang(p.name, locale)} />
                      </div>
                      <p {...s(`products.${p.id}`)} />
                      <div className="prod-dl">
                        {/* The product's name, unseen, so each link says whose file it is: the
                            visible labels repeat across the two cards. */}
                        {p.downloads.map((d) => {
                          const label = s(`products.${d.key}`)
                          return (
                            <a key={d.key} className="btn sm" href={d.href} download lang={label.lang}>
                              <span className="sr-only" lang={textLang(p.name, locale)}>
                                {`${p.name} `}
                              </span>
                              {label.children}
                            </a>
                          )
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </section>

            <section id="permission">
              <div className="wrap">
                {head('permission')}
                <div className="perm">
                  {(
                    [
                      ['y', 'may', ['show', 'press', 'badge']],
                      ['a', 'ask', ['advertising', 'merchandise', 'cobranding']],
                      ['n', 'mayNot', ['endorsement', 'naming', 'modifying']],
                    ] as const
                  ).map(([cls, key, items]) => (
                    <div key={key} className={`card ${cls}`}>
                      <h4 {...s(`permission.${key}.title`)} />
                      <ul>
                        {items.map((item) => (
                          <li key={item} {...s(`permission.${key}.items.${item}`)} />
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
                <div className="card contact">
                  <p {...s('permission.contact')} />
                  <Link className="btn solid" href={localeHref('/contact', locale)} lang={lang('permission.talk')}>
                    {rich('permission.talk')} <RightArrow />
                  </Link>
                </div>
              </div>
            </section>
          </div>
          <aside className="side">
            <div className="sidein">
              <div className="tools">
                <button type="button" className="share" data-share {...s('rail.share')} />
                <button
                  type="button"
                  className="circ"
                  data-rail="hide"
                  aria-label={hide.text}
                  title={hide.text}
                  lang={hide.lang}
                >
                  <RailIcon dir="hide" />
                </button>
              </div>
              <div className="toccard">
                <div className="tochd" id="bk-contents" {...s('rail.contents')} />
                <nav id="toc" aria-labelledby="bk-contents">
                  {toc.map(([id, label]) => (
                    <a key={id} href={`#${id}`} {...label} />
                  ))}
                </nav>
              </div>
            </div>
          </aside>
        </div>
      </div>
      <button
        type="button"
        className="btn"
        id="reopen"
        data-rail="show"
        aria-label={show.text}
        title={show.text}
        lang={show.lang}
      >
        <RailIcon dir="show" />
      </button>
    </BrandRoot>
  )
}
