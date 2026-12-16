import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

/**
 * The rebuilt pages' look, for the pages that are not rebuilt: Contact, the
 * legal documents and the blog (design QA, 16 Dec 2026).
 *
 * Utilities over the `--rb-*` tokens rather than a stylesheet, and that is a
 * constraint, not a taste. Contact and the legal pages render through the
 * Korean and Japanese catch-alls (`marketing/registry.tsx`), and a page there
 * that imports CSS puts that CSS on every page the catch-all renders. The
 * values are the rebuilt pages' own, read off FAQ, Media and Institutional
 * (their `.rb-wrap`, `.hero`, `.lead` and `.btn-primary`), so these pages line
 * up with them rather than resembling them.
 */

/** `.rb-wrap`: the 1240px content column with 24px gutters (124px in from the edge at 1440). */
export const RB_WRAP = 'mx-auto w-full max-w-rb-container px-6'

/**
 * `.btn.btn-primary` as the rebuilt pages finally render it: periwinkle in both
 * themes, 12px medium uppercase at 0.12em, 15px by 20px, so 46px tall with its
 * 14px arrow. The arrow nudges 3px on hover, as theirs does.
 */
export const RB_BTN_PRIMARY = cn(
  'inline-flex min-h-[46px] items-center justify-center gap-[10px] whitespace-nowrap px-5 py-[15px]',
  'border border-rb-btn bg-rb-btn text-rb-on-btn',
  'text-[12px] font-medium uppercase leading-none tracking-[.12em]',
  'transition-colors hover:border-rb-btn-hover hover:bg-rb-btn-hover',
  'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[3px] focus-visible:outline-rb-accent',
  'disabled:cursor-not-allowed disabled:opacity-60',
  '[&_svg]:size-[14px] [&_svg]:transition-transform hover:[&_svg]:translate-x-[3px] motion-reduce:[&_svg]:transition-none'
)

/**
 * Where a Japanese title may wrap. At the rebuilt sizes プライバシーポリシー
 * no longer fits a phone and broke as プライバシ / ーポリシー, with the long
 * vowel mark opening the line. `line-break: strict` forbids that everywhere;
 * `auto-phrase` breaks between phrases (プライバシー / ポリシー) where the
 * browser supports it, and is plain `normal` for Latin text.
 */
const TITLE_BREAKS = '[line-break:strict]'

/**
 * A page title at the rebuilt `h1` sizes: `text-rb-h1` is FAQ's and Media's
 * (78px at 1440, 42px at 390), `text-rb-h1-inner` Institutional's (66px and
 * 38px), which the long-form documents take.
 */
export const RB_TITLE = cn('text-rb-h1 text-balance text-rb-fg', TITLE_BREAKS)
export const RB_TITLE_INNER = cn('text-rb-h1-inner text-balance text-rb-fg', TITLE_BREAKS)

/** `.hero .lead`. */
export const RB_LEAD = 'text-rb-lead max-w-[560px] text-pretty text-rb-fg-2'

/**
 * Where FAQ's and Media's `h1` starts below the header: 142px at 1440 and 72px
 * at 390. Their breadcrumb and eyebrow take part of that; these pages have
 * neither, so the padding takes all of it and the titles land in the same place.
 */
export const RB_INTRO_TOP = 'pt-[clamp(72px,9.86vw,142px)]'

/**
 * The rebuilt inner-page hero: dotted ground fading into the page, then the
 * title and lead, 40px above the content (`paddingBottom: 40` on Media's and
 * FAQ's heroes, whose first section then adds 10px).
 */
export function PageIntro({
  title,
  titleLang,
  lead,
  leadLang,
}: {
  title: ReactNode
  titleLang?: string
  lead?: ReactNode
  leadLang?: string
}) {
  return (
    <section
      className={cn(
        'relative overflow-hidden pb-10',
        RB_INTRO_TOP,
        // `.dots` and `.hero.dots::after`, in both themes.
        'bg-[radial-gradient(circle,rgba(18,18,20,0.22)_1px,transparent_1.3px)] bg-[length:28px_28px]',
        'dark:bg-[radial-gradient(circle,rgba(255,255,255,0.085)_1px,transparent_1.3px)]',
        "after:pointer-events-none after:absolute after:inset-0 after:content-['']",
        'after:bg-[linear-gradient(180deg,rgba(246,246,246,0)_55%,var(--rb-bg))]',
        'dark:after:bg-[linear-gradient(180deg,rgba(17,17,20,0)_55%,var(--rb-bg))]'
      )}
    >
      <div className={cn(RB_WRAP, 'relative z-[1]')}>
        <h1 className={cn(RB_TITLE, 'max-w-[15ch]')} lang={titleLang}>
          {title}
        </h1>
        {lead ? (
          <p className={cn(RB_LEAD, 'mt-6')} lang={leadLang}>
            {lead}
          </p>
        ) : null}
      </div>
    </section>
  )
}
