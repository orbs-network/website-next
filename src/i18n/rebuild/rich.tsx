import Link from 'next/link'
import type { ReactNode } from 'react'
import { LiveStat } from '@/app/components/rebuild/live-stat'
import { OrbsMark } from '@/components/icons'
import { docsUrl, PORTAL_URL } from '@/app/lib/site'
import { INTEGRATION_COUNTS } from '@/content/shared/integrations'
import { localeHref } from '@/i18n/availability'
import type { Locale } from '@/i18n/locales'
import type { LinkTarget, TagSpec, TagSpecs } from './compile'
import tagsJson from './tags.json'

/**
 * Rich-text renderers for the rebuild's messages.
 *
 * `compile.ts` turns every attributed element in the copy into a numbered tag
 * (`<t0>`) and records its attributes in `tags.json`. This builds the matching
 * renderer map for `t.rich`, so no catalog string ever reaches
 * `dangerouslySetInnerHTML` (SPEC RB-20): the only elements that can render are
 * the ones handled here.
 *
 * Server-side only by intent: `tags.json` is not something to ship to the
 * browser. Client widgets receive already-rendered nodes or plain strings.
 */

type Renderer = (chunks: ReactNode) => ReactNode

/*
 * Both maps below also carry the counts the copy may name as `{venueCount}`
 * and the like (`COPY_ARGUMENTS` in compile.ts), from the integration
 * inventory, so a count is never typed into the copy by hand.
 */

const SPECS = tagsJson as Record<Locale, TagSpecs>

const PLAIN: Record<string, Renderer> = {
  b: (c) => <b>{c}</b>,
  em: (c) => <em>{c}</em>,
  span: (c) => <span>{c}</span>,
  br: () => <br />,
  wbr: () => <wbr />,
}

const EXTERNAL = { target: '_blank', rel: 'noopener' } as const

/**
 * Internal links go to the reader's locale only where that page exists in it;
 * otherwise to the English page (the blog, and anything not yet localised).
 * `localeHref` owns that rule for the language selector too.
 */
export function linkHref(locale: Locale, to: LinkTarget): string {
  if ('route' in to) return localeHref(to.route, locale)
  if ('docs' in to) return docsUrl(to.docs)
  if ('portal' in to) return PORTAL_URL
  return to.href
}

/** Renders one attributed element around its chunks. */
function renderSpec(locale: Locale, spec: TagSpec, chunks: ReactNode): ReactNode {
  switch (spec.kind) {
    case 'link': {
      const href = linkHref(locale, spec.to)
      if ('route' in spec.to) {
        return (
          <Link href={href} className={spec.className}>
            {chunks}
          </Link>
        )
      }
      return (
        <a href={href} className={spec.className} {...EXTERNAL}>
          {chunks}
        </a>
      )
    }
    case 'el': {
      const El = spec.el
      return (
        <El className={spec.className} role={spec.role} aria-label={spec.ariaLabel} aria-hidden={spec.ariaHidden}>
          {chunks}
        </El>
      )
    }
    // The fallback figure stays in the markup; the live value replaces it
    // client-side without a layout shift (SPEC RB-22).
    case 'staking':
      return (
        <LiveStat kind="total" locale={locale}>
          {chunks}
        </LiveStat>
      )
    case 'img':
      if (spec.src === 'assets/orbs-mark.svg') return <OrbsMark aria-hidden="true" />
      throw new Error(`No renderer for image ${spec.src} in the rebuild copy`)
  }
}

export function richTagsFromSpecs(locale: Locale, specs: Record<string, TagSpec>): Record<string, Renderer | number> {
  const map: Record<string, Renderer> = { ...PLAIN }
  for (const [name, spec] of Object.entries(specs)) map[name] = (chunks) => renderSpec(locale, spec, chunks)
  return { ...map, ...INTEGRATION_COUNTS }
}

/** Renderer map for one message, with the copy's counts: pass it as the second argument to `t.rich`. */
export function richTags(locale: Locale, page: string, key: string): Record<string, Renderer | number> {
  return richTagsFromSpecs(locale, SPECS[locale][page]?.[key] ?? {})
}

type TextRenderer = (chunks: string) => string

/**
 * Handlers for `t.markup` where only text can go: metadata, `alt`,
 * `aria-label`, plus the copy's counts. Keeps the words and drops every tag, including the `<wbr>`
 * break hints in the Japanese messages (`linebreak.ts`), which `t()` alone
 * would refuse to format.
 */
export function textTags(locale: Locale, page: string, key: string): Record<string, TextRenderer | number> {
  const map: Record<string, TextRenderer> = {
    b: (c) => c,
    em: (c) => c,
    span: (c) => c,
    br: () => ' ',
    wbr: () => '',
  }
  for (const name of Object.keys(SPECS[locale][page]?.[key] ?? {})) map[name] = (c) => c
  return { ...map, ...INTEGRATION_COUNTS }
}
