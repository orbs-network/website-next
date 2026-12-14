import Image from 'next/image'
import { H2 } from '@/app/components/typography'
import { cn } from '@/lib/utils'
import type { Locale } from '@/i18n/locales'
import { textLang } from '@/i18n/script'

export type LogoRowItem = {
  /** Brand or chain name. Not translated — a proper noun. */
  name: string
  /**
   * Optional mark, with its INTRINSIC dimensions.
   *
   * The dimensions are required alongside the source because these are not all
   * square. Chain marks are round (250x250); the institutional wordmarks are
   * wide (Fireblocks is 227x35, Blackhole 1249x107). A fixed 32x32 box with
   * `object-contain` squeezed the wide ones to roughly five pixels tall — the
   * mark was technically present and completely illegible.
   *
   * Rendered at a fixed HEIGHT with automatic width, so every mark reads at the
   * same optical weight whatever its proportions.
   */
  logo?: {
    src: string
    width: number
    height: number
    /**
     * The same mark drawn for a light background, when the brand has one.
     *
     * `src` is the dark-theme mark. Multicolour marks cannot be CSS-inverted
     * without inverting their brand colours, so where the design supplies a
     * dark-ink variant it ships as its own file and the theme picks one. Same
     * intrinsic dimensions as `src` — swapping themes must not reflow the row.
     */
    onLight?: string
  }
  /**
   * Invert the mark in the light theme.
   *
   * The institutional signer wordmarks are monochrome `fill="white"` SVGs —
   * invisible on a light background, which is what they were on until this was
   * caught in review. Inverting turns them black in light mode and leaves them
   * white in dark, which is what a light variant of a monochrome wordmark would
   * be anyway.
   *
   * Opt-in per item, NOT applied to the row: chain logos are full-colour brand
   * marks and inverting those would be actively wrong.
   */
  invertOnLight?: boolean
  /**
   * The mark already spells the name, so do not print it again beside it.
   *
   * Chain marks are icons — a circle with a symbol — and need the name in text
   * next to them. Venue marks are WORDMARKS: PancakeSwap's logo is the word
   * "PancakeSwap", so rendering the name too produced "PancakeSwap
   * PANCAKESWAP" across the whole row.
   *
   * The name is not dropped, only hidden: the image is `alt=""`, so without a
   * text node the list item would have no accessible name at all and a screen
   * reader would read six empty bullets.
   */
  wordmark?: boolean
}

/**
 * A row of names, optionally with their marks.
 *
 * Covers three things that are the same shape: the chains Orbs Agentic runs on,
 * the venues that have integrated the institutional stack, and the signers it
 * works with. Generalised from `ChainLogos` when the second and third appeared
 * rather than growing a near-duplicate beside it.
 *
 * The logos are DECORATIVE. Each one sits beside the chain's name as visible
 * text, so alt text would have a screen reader announce "Ethereum, Ethereum"
 * for every chain in the list. (An earlier version of this component named the
 * images, on the reasoning that the names appeared nowhere else — they do, in
 * the span right next to them.)
 *
 * The list lives in code rather than in a catalog because chain names are
 * proper nouns: "Ethereum" is "Ethereum" in every locale.
 */
export function LogoRow({
  title,
  titleHidden = false,
  sub,
  items,
  spread = false,
  marquee = false,
  className,
  locale,
}: {
  title: string
  /**
   * Hide the heading visually, keeping it for assistive technology.
   *
   * Some rows are drawn as a bare strip of marks between two rules, with no
   * visible heading. The list still needs a name — "list of six items" is not
   * useful — so the heading stays in the accessibility tree rather than being
   * deleted.
   */
  titleHidden?: boolean
  /** Optional line under the heading. */
  sub?: string
  items: readonly LogoRowItem[]
  /**
   * Spread the marks across the full width from `xl` up, first mark at the
   * left edge and last at the right, instead of centring them as a cluster.
   * The home page's venue strip is drawn that way; rows with a visible heading
   * read better centred under it, so it is opt-in.
   */
  spread?: boolean
  /**
   * Scroll the marks sideways in a slow, continuous loop instead of laying
   * them out as a row (#275). Takes precedence over `spread`.
   *
   * The home venue strip outgrew one line at nine marks: spread across the
   * column they no longer fit at any desktop width, and wrapped they read as a
   * grid rather than a strip. See `LogoMarquee` for how the loop is built.
   */
  marquee?: boolean
  /** Merged onto the section, e.g. a rule above it. */
  className?: string
  /** The document's locale. Each string's own `lang` is derived from it. */
  locale: Locale
}) {
  return (
    <section className={cn('container py-20', className)}>
      <H2 className={cn('text-balance text-center', titleHidden && 'sr-only')} lang={textLang(title, locale)}>
        {title}
      </H2>

      {sub && (
        <p className="mx-auto mt-4 max-w-2xl text-center text-muted-foreground" lang={textLang(sub, locale)}>
          {sub}
        </p>
      )}

      {marquee ? (
        <LogoMarquee items={items} label={title} locale={locale} />
      ) : (
        <ul
          className={cn(
            'mt-12 flex flex-wrap items-center justify-center gap-x-10 gap-y-8',
            // `xl`, not `lg`: six venue marks need about 1030px with their gaps,
            // and at 1024 the column is 958 — a forced single line there scrolled
            // the page sideways. Below `xl` they wrap as a centred cluster.
            spread && 'xl:flex-nowrap xl:justify-between'
          )}
        >
          {items.map((item) => (
            <LogoItem key={item.name} item={item} locale={locale} />
          ))}
        </ul>
      )}
    </section>
  )
}

/**
 * The marks in a slow, seamless, endless sideways loop.
 *
 * The technique is `Marquee`'s: the list twice in a row on one track, and one
 * CSS animation moving the track left by half its width — exactly one copy —
 * before starting over. At that instant the second copy sits where the first
 * began, so the restart cannot be seen. No scroll listener, no rAF loop, no
 * client JavaScript.
 *
 * What makes the seam seamless rather than nearly so:
 * - The track is `w-max`, so `-50%` is half the CONTENT. On a plain block it
 *   would be half the column, and the loop would jump by the difference.
 * - Each copy carries half the gap as padding at both ends, so the space
 *   across the seam equals the space between any two marks.
 *
 * The duplicate is `aria-hidden` and `inert`: a screen reader meets each venue
 * once, and nothing in the copy can take focus.
 *
 * It stops on hover, and on keyboard focus: the strip itself is a tab stop.
 * The marks are images and text, nothing focusable, so without that a
 * `focus-within` pause could never fire and a keyboard user would have no way
 * to stop it. A tab stop rather than a Pause button, because the client
 * declined a visible control on the other marquee (see `Marquee`); this keeps
 * the strip clean while still giving the keyboard what hover gives the mouse.
 *
 * It does not move at all for readers who prefer reduced motion. They get the
 * first copy alone, wrapped as a centred cluster so every mark is on screen,
 * with the edge fade removed.
 */
function LogoMarquee({
  items,
  label,
  locale,
}: {
  items: readonly LogoRowItem[]
  /** Names the tab stop — the row's heading. */
  label: string
  locale: Locale
}) {
  const copy = (duplicate: boolean) => (
    <ul
      aria-hidden={duplicate || undefined}
      inert={duplicate}
      className={cn(
        // A shorter roster must still fill the column, or the loop exposes a gap.
        // Extra space is shared equally between marks and across the copy seam.
        'flex min-w-[100cqw] shrink-0 items-center justify-around gap-x-16 px-8',
        'motion-reduce:w-full motion-reduce:shrink motion-reduce:flex-wrap motion-reduce:justify-center motion-reduce:gap-y-8',
        // Below `sm`, still too: two columns, every mark whole. A phone's
        // column holds about one and a half marks, so the loop always showed
        // one cut off at an edge (feedback 2026-12-14).
        'max-sm:grid max-sm:w-full max-sm:min-w-0 max-sm:shrink max-sm:grid-cols-2 max-sm:gap-x-6 max-sm:gap-y-8 max-sm:px-0',
        'max-sm:[&>li]:min-w-0 max-sm:[&>li]:justify-center max-sm:[&_img]:max-w-full',
        duplicate && 'motion-reduce:hidden max-sm:hidden'
      )}
    >
      {items.map((item) => (
        <LogoItem key={item.name} item={item} locale={locale} />
      ))}
    </ul>
  )

  return (
    /*
      The tab stop. Outside the masked box on purpose: the edge fade would
      fade its focus ring out along with the marks.
    */
    <div
      role="group"
      aria-label={label}
      lang={textLang(label, locale)}
      tabIndex={0}
      data-testid="logo-marquee"
      className="group/marquee mt-12 ring-offset-background focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring focus-visible:ring-offset-8"
    >
      <div
        className={cn(
          // Clips the track, so the moving strip cannot widen the page.
          'overflow-hidden [container-type:inline-size]',
          // Marks fade in and out at the column edges rather than being cut off.
          '[mask-image:linear-gradient(to_right,transparent,#000_8%,#000_92%,transparent)]',
          'motion-reduce:[mask-image:none] max-sm:[mask-image:none]'
        )}
      >
        {/*
          The play state is set on the element running the animation — on a
          wrapper it does nothing to the child (see `Marquee`) — and keyed off
          the tab stop's hover and focus through the group.
        */}
        <div
          data-testid="logo-marquee-track"
          className={cn(
            'flex w-max animate-marquee-slow',
            'group-hover/marquee:[animation-play-state:paused] group-focus-within/marquee:[animation-play-state:paused]',
            'motion-reduce:w-full motion-reduce:animate-none max-sm:w-full max-sm:animate-none'
          )}
        >
          {copy(false)}
          {copy(true)}
        </div>
      </div>
    </div>
  )
}

/** One entry: the mark, or its theme pair, and the name — visible, or for screen readers only. */
function LogoItem({ item, locale }: { item: LogoRowItem; locale: Locale }) {
  return (
    <li className="flex items-center gap-3">
      {item.logo?.onLight && <LogoImage logo={{ ...item.logo, src: item.logo.onLight }} className="dark:hidden" />}
      {item.logo && (
        <LogoImage
          logo={item.logo}
          className={cn(item.logo.onLight && 'hidden dark:block', item.invertOnLight && 'invert dark:invert-0')}
        />
      )}
      <span
        className={cn('text-detail font-medium uppercase tracking-wide text-fg-muted', item.wordmark && 'sr-only')}
        /*
          Partner and chain names are proper nouns — "Ethereum" is
          "Ethereum" in every locale — so this was hardcoded `lang="en"`.
          Right in effect, but a claim rather than a rule, and in an
          ENGLISH document it emitted a redundant attribute on every
          item. Derived now: `undefined` in English, 'en' inside a
          Japanese or Korean document.
        */
        lang={textLang(item.name, locale)}
      >
        {item.name}
      </span>
    </li>
  )
}

/**
 * One mark. Decorative: the name is text beside it (see `LogoRow`).
 *
 * A theme pair renders both images, one hidden with `display: none` — lazy
 * `next/image` does not fetch a hidden image, so a reader downloads only the
 * variant their theme shows.
 */
function LogoImage({ logo, className }: { logo: NonNullable<LogoRowItem['logo']>; className?: string }) {
  return (
    <Image
      src={logo.src}
      alt=""
      width={logo.width}
      height={logo.height}
      /*
        Without this every mark is requested at its intrinsic size —
        next/image treats `width` as the rendered width, so a 2000px
        chain icon and a 1249px wordmark were being fetched at up to
        3840px to be displayed 32px high.
      */
      sizes="10rem"
      className={cn(
        // Fixed height, automatic width — but CAPPED. Blackhole is
        // 1249x107, which at 32px high is 373px wide: on a 390px
        // viewport that one mark plus its name pushed the document
        // past the viewport and the whole page scrolled sideways.
        'h-8 w-auto max-w-[10rem] object-contain',
        className
      )}
    />
  )
}
