/**
 * The rebuilt FAQ page's fixed data (SPEC RB-16): the order of its sections
 * and questions. Copy is not here; it comes from the rebuild catalog
 * (`rb.faq`), and the answers' links are tags in that copy (`tags.json`), so
 * the docs and the partner portal resolve through `docsUrl` and `PORTAL_URL`
 * and site pages through `localeHref`, like every other rebuilt page.
 */

/**
 * The four sections, in the reference's order, each with its questions. A
 * section's id is its anchor, the target of the section nav beside the list.
 */
export const FAQ_SECTIONS = [
  { id: 'orbs', items: ['orbs', 'layer3', 'products'] },
  { id: 'trading', items: ['dperps', 'dspot', 'twap', 'integrate', 'custody', 'chains'] },
  { id: 'staking', items: ['execution', 'guardians', 'launch'] },
  { id: 'start', items: ['audits', 'start'] },
] as const

export type FaqSectionId = (typeof FAQ_SECTIONS)[number]['id']

/** Site pages the page itself links to (the answers' links are in the copy), through `localeHref`. */
export const FAQ_ROUTES = {
  home: '/',
  contact: '/contact/',
} as const

/**
 * How far below the top of the window a section's heading has to pass before
 * the section nav marks it current: the reference's `site.js`, unchanged.
 */
export const CURRENT_LINE_PX = 200

/**
 * The section the reader is in: the last one whose top has passed
 * `CURRENT_LINE_PX`, or the first while none has. Pure, so the rule is tested
 * apart from scrolling.
 */
export function currentSection<T extends string>(sections: readonly { id: T; top: number }[]): T {
  let current = sections[0].id
  for (const { id, top } of sections) if (top < CURRENT_LINE_PX) current = id
  return current
}

/** Which edges of the mobile pill row have more pills past them, and so fade. */
export type PillRowFade = 'none' | 'start' | 'end' | 'both'

/**
 * The pill row's fade from its scroll position: an edge fades only while
 * there is more row beyond it, so the fade says "swipe this way" and stops
 * when there is nothing left. A pixel of slack absorbs fractional scroll
 * offsets at either end.
 */
export function pillRowFade(scrollLeft: number, scrollWidth: number, clientWidth: number): PillRowFade {
  const before = scrollLeft > 1
  const after = scrollLeft < scrollWidth - clientWidth - 1
  return before && after ? 'both' : before ? 'start' : after ? 'end' : 'none'
}
