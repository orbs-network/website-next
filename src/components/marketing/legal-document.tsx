import { cn } from '@/lib/utils'
import { MarkdownProse } from './markdown-prose'
import { RB_INTRO_TOP, RB_TITLE_INNER, RB_WRAP } from './rb-page'
import type { Locale } from '@/i18n/locales'
import { textLang } from '@/i18n/script'

/**
 * Renders a legal document from markdown.
 *
 * A server component, so the markdown parser runs at build and none of it
 * reaches the browser — these pages ship as static HTML. The element treatment
 * lives in `MarkdownProse`, shared with the FAQ answers.
 */
export function LegalDocument({
  markdown,
  title,
  locale,
  lang,
  dir,
}: {
  markdown: string
  /**
   * The page's title, rendered as the `h1` when the document has none of its
   * own.
   *
   * Only the privacy policy opens with `#`. The two terms documents start at
   * `##` and the accessibility declaration has no headings at all — it uses
   * bold runs — so those three pages had no `h1`, which leaves screen-reader
   * heading navigation with nothing to land on and gives the page no
   * document-level heading for search.
   */
  title: string
  /**
   * The document's locale — the ROUTE's language, used to derive each
   * catalog string's own `lang`.
   *
   * Distinct from `lang` below, and both are needed.
   */
  locale: Locale
  /**
   * The DOCUMENT's own language, when it differs from the route.
   *
   * KEPT, unlike the section-level `lang` props #103 removes elsewhere, and
   * the difference is the point. Those were a guess about several strings;
   * this is a fact about one document. The accessibility declaration is
   * written in Hebrew and served at an English URL, so the article genuinely
   * is `lang="he" dir="rtl"` — it is not standing in for per-string marking.
   */
  lang?: string
  dir?: 'ltr' | 'rtl'
}) {
  /*
    Matched at the start of a line, since `#` occurs mid-sentence in legal text
    — and the heading must have TEXT after it.

    `/^#\s/m` also matched a bare `#` on its own line, because `\s` includes the
    newline. The dTWAP disclaimer opens with exactly that, an empty heading left
    over from the legacy content, so the document was judged to supply its own
    `h1`, the catalog title was suppressed, and the page rendered an empty `h1`
    with nothing for heading navigation to land on. The legacy page has the same
    hole; there is no reason to carry it forward.

    Still ONLY `#`, not `##`. The two terms documents and the grant terms open
    at `##` and depend on the catalog title for their `h1` — broadening this to
    any heading level would silently take that away from them, which is a worse
    bug than the one being fixed.
  */
  const hasOwnHeading = /^#[ \t]+\S/m.test(markdown)

  return (
    /*
      On the rebuilt column, ground and title position (design QA, 16 Dec
      2026): the title starts where FAQ's and Media's does, at the column's
      left edge, and the text runs beneath it at a reading measure rather than
      centred in the page.
    */
    <section className={cn('bg-rb-bg text-rb-fg', RB_INTRO_TOP, 'pb-rb-section')}>
      <div className={RB_WRAP}>
        {/*
          Deliberately OUTSIDE the article, which is where `lang` and `dir` live.
          The title comes from the message catalog in the ROUTE's language, while
          the document may be in another — the accessibility declaration is
          Hebrew but titled in English. Inside the article it would inherit
          `lang="he" dir="rtl"` and be announced as Hebrew, set right-aligned.

          The same classes as a document's own `#` (`MarkdownProse`'s document
          scale), so the four legal pages share one title whichever supplies it.
        */}
        {!hasOwnHeading && (
          <h1 className={cn(RB_TITLE_INNER, 'mb-10')} lang={textLang(title, locale)}>
            {title}
          </h1>
        )}

        <article
          lang={lang}
          dir={dir}
          className={cn(
            'max-w-[47.5rem]',
            // `text-start`, not `text-left`: with `dir="rtl"` the logical property
            // flips and Hebrew sets from the right, which a physical `left` would
            // not do.
            'text-start',
            // Spacing lives here rather than on each mapped element so the rhythm
            // is described once, in document order.
            '[&>*+*]:mt-4 [&>h2]:mt-12 [&>h3]:mt-8 [&>h4]:mt-8 [&>h5]:mt-6 [&>h6]:mt-6 [&>ul]:mt-4 [&>ol]:mt-4',
            // A heading straight under another (the Terms' "Last Revised"
            // under its subtitle) sits with it rather than a section away. The
            // NFT rules split their title over two `#` lines; the negative
            // margin collapses with the first one's 40px to leave a line gap.
            '[&>h2+h3]:mt-3 [&>h1+h1]:-mt-8'
          )}
        >
          {/*
            `locale` marks each block of the document with its own language.
            That is additive to the article's `lang` above rather than a
            replacement: the article says what the document is, and this catches
            the runs inside it that are not — English defined terms and company
            names inside Japanese clauses, which the privacy policy is full of.
          */}
          <MarkdownProse locale={locale} scale="document">
            {markdown}
          </MarkdownProse>
        </article>
      </div>
    </section>
  )
}
