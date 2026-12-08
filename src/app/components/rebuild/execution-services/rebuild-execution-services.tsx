import Link from 'next/link'
import { getTranslations } from 'next-intl/server'
import type { ReactNode } from 'react'
import { docsUrl } from '@/app/lib/site'
import { localeHref } from '@/i18n/availability'
import type { Locale } from '@/i18n/locales'
import { richTags, textTags } from '@/i18n/rebuild/rich'
import { textLang } from '@/i18n/script'
import { ExecutionMark, Icon } from '../line-icons'
import type { StringProps } from '../string-props'
import { EsHeroArt } from './es-hero-art'
import { ES_DOCS, ES_ROUTES, LAMBDA_CODE, LAMBDA_DOTS, VM_LANGUAGES } from './es-model'
import { LambdaRun } from './lambda-run'
import { LangCycle } from './lang-cycle'
import './execution-services.css'

const EXTERNAL = { target: '_blank', rel: 'noopener' } as const

const LAMBDA_CHIPS = ['lambda.chips.libraries', 'lambda.chips.externalData', 'lambda.chips.triggers'] as const
const VM_CHIPS = ['vm.chips.anyLanguage', 'vm.chips.docker', 'vm.chips.alwaysOn'] as const

/** The Lambda example's code as one string, for its language (Latin, like any code). */
const LAMBDA_CODE_SAMPLE = LAMBDA_CODE.flat()
  .map((tok) => (typeof tok === 'string' ? tok : tok.text))
  .join('')

/**
 * The rebuilt Execution Services page (SPEC RB-08) for `/execution-services/`,
 * `/ko/execution-services/` and `/jp/execution-services/`: one composition,
 * all copy from the rebuild catalog (`rb.execution-services`, plus
 * `rb.common` for the shared words and the Lambda run's script strings).
 *
 * A server component. The moving parts: the hero's dots are SVG animations
 * (no script), the Lambda run is `LambdaRun` and the VM's languages are
 * `LangCycle`, both client islands over server-rendered markup.
 *
 * Layout is execution-services.css, transcribed from the reference. It relies
 * on this element sitting directly in `<main>` and on the sections being its
 * direct children, as they are in the reference.
 */
export async function RebuildExecutionServices({ locale }: { locale: Locale }) {
  const t = await getTranslations({ locale, namespace: 'rb.execution-services' })
  const common = await getTranslations({ locale, namespace: 'rb.common' })
  const text = (key: string) => t.markup(key, textTags(locale, 'execution-services', key))
  const rich = (key: string): ReactNode => t.rich(key, richTags(locale, 'execution-services', key))
  /** The language of one string, when it differs from the page's (#103). */
  const lang = (key: string) => textLang(text(key), locale)
  const s = (key: string): StringProps => ({ lang: lang(key), children: rich(key) })
  /** A product or language name: not catalog copy, the same in every language. */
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

  const start = commonText('footer.startBuilding')
  /** "Start building": the Execution Services docs, in a new tab. */
  const startBuilding = () => (
    <a className="x-link btn btn-primary" href={docsUrl(ES_DOCS.start)} {...EXTERNAL} lang={start.lang}>
      {start.text} <Icon name="arrow" />
    </a>
  )

  const eyebrow = text('hero.eyebrow')
  const lambdaLabel = text('lambda.app.label')
  const script = {
    ready: commonText('script.ready').text,
    running: commonText('script.running').text,
    waiting: commonText('script.waitingForEvent').text,
    received: commonText('script.eventReceived').text,
    runningFunction: commonText('script.runningFunction').text,
    completed: commonText('script.runCompleted').text,
  }

  return (
    <div className="rb rb-es">
      <section className="hero rvb-hero">
        <div className="rb-wrap rvb-hero-grid">
          <div className="rvb-hero-copy">
            <nav className="breadcrumb" aria-label={text('hero.breadcrumbLabel')} lang={lang('hero.breadcrumbLabel')}>
              <Link href={route(ES_ROUTES.home)} {...s('hero.breadcrumbHome')} />
              <span aria-hidden="true">/</span>
              <span {...commonS('nav.products')} />
              <span aria-hidden="true">/</span>
              <span {...literal('Execution Services')} />
            </nav>
            {/* The mark sits inside the catalog's brackets: "[" mark "Network / Compute ]". */}
            <span className="eyebrow pm-label accent" lang={textLang(eyebrow, locale)}>
              [<ExecutionMark />
              {eyebrow.replace(/^\[\s*/, '')}
            </span>
            <h1 {...s('hero.title')} />
            <p className="lead" {...s('hero.lead')} />
            <div className="cta-row">
              {startBuilding()}
              <Link className="link-quiet" href={route(ES_ROUTES.overview)} {...s('hero.aboutNetwork')} />
            </div>
          </div>
          <div className="rvb-hero-art" aria-hidden="true">
            <EsHeroArt />
          </div>
        </div>
      </section>

      <section className="rvb-sec ip-anchor" id="lambda">
        <div className="rb-wrap">
          <span className="eyebrow" {...s('lambda.eyebrow')} />
          <div className="rvb-2col mid">
            <div>
              <h2 {...literal('Orbs Lambda')} />
              <p className="rvb-sub" {...s('lambda.sub')} />
              <p className="rvb-desc" {...s('lambda.desc')} />
              <div className="rvb-chips">
                <span className="chip" {...literal('JavaScript')} />
                {LAMBDA_CHIPS.map((k) => (
                  <span key={k} className="chip" {...s(k)} />
                ))}
              </div>
            </div>
            <LambdaRun label={lambdaLabel} lang={textLang(lambdaLabel, locale)} script={script}>
              <div className="rvb-app-in">
                <div className="rvb-app-head">
                  <span {...s('lambda.app.title')} />
                  <span className="rvb-st" data-st="" data-s="idle" {...s('lambda.app.ready')} />
                </div>
                <div className="rvb-tiles">
                  <div className="rvb-tile">
                    <small {...s('lambda.app.trigger')} />
                    <b {...s('lambda.app.onchainEvent')} />
                  </div>
                  <div className="rvb-tile fn">
                    <small {...s('lambda.app.function')} />
                    <b {...s('lambda.app.runFunction')} />
                  </div>
                </div>
                <div className="rvb-code" lang={textLang(LAMBDA_CODE_SAMPLE, locale)}>
                  {LAMBDA_CODE.map((tokens, i) => (
                    <span key={i} className="ln">
                      {tokens.map((tok, j) =>
                        typeof tok === 'string' ? (
                          tok
                        ) : (
                          <span key={j} className={tok.cls}>
                            {tok.text}
                          </span>
                        )
                      )}
                    </span>
                  ))}
                </div>
                <div className="rvb-run">
                  <span data-run="" {...s('lambda.app.runCompleted')} />
                  <span className="rvb-dots">
                    {Array.from({ length: LAMBDA_DOTS }, (_, i) => (
                      <i key={i} className="on" />
                    ))}
                  </span>
                </div>
              </div>
            </LambdaRun>
          </div>
        </div>
      </section>

      <section className="rvb-sec ip-anchor" id="vm">
        <div className="rb-wrap">
          <span className="eyebrow" {...s('vm.eyebrow')} />
          <div className="rvb-2col mid">
            <div>
              <h2 {...literal('Orbs VM')} />
              <p className="rvb-sub" {...s('vm.sub')} />
              <p className="rvb-desc" {...s('vm.desc')} />
              <div className="rvb-chips">
                {VM_CHIPS.map((k) => (
                  <span key={k} className="chip" {...s(k)} />
                ))}
              </div>
            </div>
            <div className="rvb-app" role="img" aria-label={text('vm.app.label')} lang={lang('vm.app.label')}>
              <div className="rvb-app-in">
                <div className="rvb-app-head">
                  <span {...s('vm.app.title')} />
                  <span className="rvb-st" data-s="run" {...s('vm.app.running')} />
                </div>
                <div className="rvb-box col">
                  {/* The catalog holds "Language" once, as the header's language menu label. */}
                  <small {...commonS('header.language')} />
                  <LangCycle>
                    {VM_LANGUAGES.map((name, i) => (
                      <span key={name} className={i === 0 ? 'on' : undefined} {...literal(name)} />
                    ))}
                  </LangCycle>
                </div>
                <div className="rvb-box">
                  <span {...s('vm.app.libraries')} />
                  <span className="rvb-add" {...s('vm.app.yourLibraries')} />
                </div>
                <div className="rvb-box">
                  <div className="rvb-docker">
                    <span className="ic">
                      <Icon name="layers" />
                    </span>
                    <div>
                      <b {...s('vm.app.docker')} />
                      <span {...s('vm.app.alwaysOnService')} />
                    </div>
                  </div>
                  <span className="rvb-beat">
                    <svg viewBox="0 0 240 26" aria-hidden="true">
                      <path d="M0 13 H30 L36 4 L42 22 L48 13 H150 L156 4 L162 22 L168 13 H240" />
                    </svg>
                  </span>
                </div>
              </div>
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
              <div className="rvb-links">
                <Link className="link-arrow" href={route(ES_ROUTES.pos)} {...commonS('nav.proofOfStake')} />
                <Link className="link-arrow" href={route(ES_ROUTES.overview)} {...s('network.overview')} />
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
            {startBuilding()}
            <Link className="btn btn-ghost" href={route(ES_ROUTES.contact)} {...s('closing.talk')} />
          </div>
        </div>
      </section>
    </div>
  )
}
