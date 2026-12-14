'use client'

import { useState } from 'react'
import type { EcosystemCategory, EcosystemFilter } from '@/content/pages/ecosystem-cards'
import type { StringProps } from '../string-props'
import { matchesFilter } from './filter-match'

export type FilterButton = { id: EcosystemFilter; count: number; label: StringProps }
export type Chip = { className?: string; label: StringProps }
export type FilterCard = {
  id: string
  name: StringProps
  href?: string
  logo: string
  categories: readonly EcosystemCategory[]
  chips: readonly Chip[]
  /** A line under the name: TradingView's attribution. */
  note?: StringProps
}

/**
 * The category filter over the ecosystem grid, as the reference's `inner.js`
 * does for `[data-ip-filter]`: one pressed button at a time, and a card shows
 * when the filter is "All" or one of its categories.
 *
 * Server-rendered with "All" pressed and every card showing, so the page reads
 * whole without script. Hidden cards are `hidden`, out of the accessibility
 * tree as well as out of sight.
 */
export function EcoFilter({
  label,
  filters,
  cards,
}: {
  label: { 'aria-label': string; lang?: string }
  filters: readonly FilterButton[]
  cards: readonly FilterCard[]
}) {
  const [filter, setFilter] = useState<EcosystemFilter>('all')

  return (
    <>
      <div className="ip-filter" role="group" {...label}>
        {filters.map(({ id, count, label }) => (
          <button key={id} type="button" aria-pressed={id === filter} lang={label.lang} onClick={() => setFilter(id)}>
            {label.children} <span>{count}</span>
          </button>
        ))}
      </div>
      <div className="ip-eco">
        {cards.map((card) => {
          const hidden = !matchesFilter(card, filter)
          const body = (
            <>
              <span className="lg">
                {/* eslint-disable-next-line @next/next/no-img-element -- marks sized by CSS; next/image would not optimise the SVGs */}
                <img src={card.logo} alt="" loading="lazy" />
              </span>
              <span className="nm" {...card.name} />
              {card.note ? <span className="note" {...card.note} /> : null}
              <span className="cats">
                {card.chips.map(({ className, label }, i) => (
                  <span key={i} className={className ? `chip ${className}` : 'chip'} {...label} />
                ))}
              </span>
            </>
          )
          return card.href ? (
            <a
              key={card.id}
              href={card.href}
              data-cat={card.categories.join(' ')}
              className="x-link"
              target="_blank"
              rel="noopener"
              hidden={hidden}
            >
              {body}
            </a>
          ) : (
            <div key={card.id} data-cat={card.categories.join(' ')} hidden={hidden}>
              {body}
            </div>
          )
        })}
      </div>
    </>
  )
}
