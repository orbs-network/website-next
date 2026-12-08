/**
 * The rebuilt Execution Services page's fixed data (SPEC RB-08): where its
 * links go and the example panels' code. Copy is not here; it comes from the
 * rebuild catalog (`rb.execution-services`).
 */

/** Docs paths, through `docsUrl` (never a docs host literal). */
export const ES_DOCS = {
  start: '/network/execution-services',
} as const

/** Site pages the page links to, through `localeHref`. */
export const ES_ROUTES = {
  home: '/',
  overview: '/overview/',
  pos: '/pos/',
  contact: '/contact/',
} as const

/** A run of code in the Lambda example: plain, or a token class (`k`eyword, `f`unction, `s`tring, `b`oolean). */
export type CodeToken = string | { cls: 'k' | 'f' | 's' | 'b'; text: string }

/** The Lambda example's function, line by line, as the reference highlights it. Code, not copy. */
export const LAMBDA_CODE: readonly (readonly CodeToken[])[] = [
  [{ cls: 'k', text: 'async function' }, ' ', { cls: 'f', text: 'onEvent' }, '(event) {'],
  ['  console.', { cls: 'f', text: 'log' }, '(', { cls: 's', text: "'New event'" }, ', event);'],
  ['  ', { cls: 'k', text: 'return' }, ' { processed: ', { cls: 'b', text: 'true' }, ' };'],
  ['}'],
]

/** The VM example's languages, in the order they light up. Names, not copy. */
export const VM_LANGUAGES = ['Python', 'JavaScript', 'Go'] as const

/** The Lambda run's progress dots. */
export const LAMBDA_DOTS = 5
