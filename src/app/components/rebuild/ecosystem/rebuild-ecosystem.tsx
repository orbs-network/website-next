import Link from 'next/link'
import { getTranslations } from 'next-intl/server'
import type { ReactNode } from 'react'
import { localeHref } from '@/i18n/availability'
import type { Locale } from '@/i18n/locales'
import { richTags, textTags } from '@/i18n/rebuild/rich'
import { textLang } from '@/i18n/script'
import type { StringProps } from '../string-props'
import { EcoFilter } from './eco-filter'
import { CARDS, CHIPS, ECOSYSTEM_ROUTES, FILTERS, filterCount } from './ecosystem-model'
import './ecosystem.css'

const NS = 'ecosystem'

/**
 * The rebuilt Ecosystem page (SPEC RB-15) for `/ecosystem/`, `/ko/ecosystem/`
 * and `/jp/ecosystem/`: one composition, all copy from the rebuild catalog
 * (`rb.ecosystem`, plus `rb.common` for the page's name).
 *
 * A server component. The one client island is the category filter with the
 * grid it filters (`EcoFilter`), server-rendered with every card showing.
 *
 * Layout is ecosystem.css, transcribed from the reference. It relies on this
 * element sitting directly in `<main>` and on the sections being its direct
 * children, as they are in the reference.
 */
export async function RebuildEcosystem({ locale }: { locale: Locale }) {
  const t = await getTranslations({ locale, namespace: `rb.${NS}` })
  const common = await getTranslations({ locale, namespace: 'rb.common' })
  const text = (key: string) => t.markup(key, textTags(locale, NS, key))
  const rich = (key: string): ReactNode => t.rich(key, richTags(locale, NS, key))
  /** The language of one string, when it differs from the page's (#103). */
  const lang = (key: string) => textLang(text(key), locale)
  const s = (key: string): StringProps => ({ lang: lang(key), children: rich(key) })
  /** A name: not catalog copy, the same in every language. */
  const literal = (value: string): StringProps => ({ lang: textLang(value, locale), children: value })
  const commonS = (key: string): StringProps => {
    const value = common.markup(key, textTags(locale, 'common', key))
    return { lang: textLang(value, locale), children: value }
  }
  const route = (path: string) => localeHref(path, locale)
  /** An accessible name from the catalog, with its language. */
  const label = (key: string) => ({ 'aria-label': text(key), lang: lang(key) })

  const filters = FILTERS.map(({ id, name }) => ({
    id,
    count: filterCount(id),
    label: name ? literal(name) : s(`filter.${id}`),
  }))
  const cards = CARDS.map(({ id, name, href, logo, categories }) => ({
    id,
    name: literal(name),
    ...(href ? { href } : {}),
    logo,
    categories,
    chips: categories.map((category) => {
      const chip = CHIPS[category]
      return 'name' in chip
        ? { className: chip.className, label: literal(chip.name) }
        : { label: s(`card.${chip.key}`) }
    }),
  }))

  return (
    <div className="rb rb-eco">
      <section className="hero dots ip-hero" style={{ paddingBottom: 40 }}>
        <div className="rb-wrap">
          <nav className="breadcrumb" {...label('hero.breadcrumbLabel')}>
            <Link href={route(ECOSYSTEM_ROUTES.home)} {...s('hero.breadcrumbHome')} />
            <span aria-hidden="true">/</span>
            <span {...commonS('nav.ecosystem')} />
          </nav>
          <span className="eyebrow accent" {...s('hero.eyebrow')} />
          <h1 style={{ maxWidth: '16ch' }} {...s('hero.title')} />
          <p className="lead" style={{ marginTop: 24, maxWidth: 640 }} {...s('hero.lead')} />
        </div>
      </section>

      <section className="section" style={{ paddingTop: 10 }}>
        <div className="rb-wrap">
          <EcoFilter label={label('filter.label')} filters={filters} cards={cards} />
          <div className="ip-callout-row" style={{ marginTop: 40 }}>
            <p {...s('callout.body')} />
            <Link className="link-arrow" href={route(ECOSYSTEM_ROUTES.contact)} {...s('callout.talk')} />
          </div>
        </div>
      </section>
    </div>
  )
}
