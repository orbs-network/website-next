/**
 * The Previous / Next bar under a step walk (reference `r16a.js`'s
 * `.r23-stepnav`): floats at the foot of a narrow screen while its section
 * fills the middle.
 */
export function StepNav({
  at,
  count,
  float,
  prev,
  next,
  go,
}: {
  /** The current step, from 0. */
  at: number
  count: number
  float: boolean
  prev: { text: string; lang?: 'en' }
  next: { text: string; lang?: 'en' }
  go: (step: number) => void
}) {
  return (
    <div className={float ? 'r23-stepnav r23-float' : 'r23-stepnav'}>
      <button
        type="button"
        className="r23-prev"
        aria-label={prev.text}
        lang={prev.lang}
        disabled={at <= 0}
        onClick={() => go(at - 1)}
      >
        &larr;
      </button>
      <span className="r23-at">
        {at + 1} / {count}
      </span>
      <button type="button" className="r23-next" lang={next.lang} disabled={at >= count - 1} onClick={() => go(at + 1)}>
        {next.text} &rarr;
      </button>
    </div>
  )
}
