import type { StringProps } from './string-props'

/**
 * A rebuilt page's FAQ (dPERPS, dSPOT, and each section of the FAQ page):
 * native disclosures, the first one open, as in the reference. The FAQ page
 * opens only its very first question, so its later sections pass
 * `openFirst={false}`.
 * No script: `<details>` toggles on click, Enter and Space by itself. Plain
 * (not async) so a story can render it with fixture strings.
 */
export function RebuildFaq({
  items,
  openFirst = true,
}: {
  items: readonly { id: string; q: StringProps; a: StringProps }[]
  openFirst?: boolean
}) {
  return (
    <div className="faq">
      {items.map(({ id, q, a }, i) => (
        <details key={id} open={openFirst && i === 0}>
          <summary {...q} />
          <div className="a">
            <p {...a} />
          </div>
        </details>
      ))}
    </div>
  )
}
