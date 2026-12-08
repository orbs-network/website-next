import type { StringProps } from './string-props'

/**
 * A rebuilt page's FAQ (dPERPS, dSPOT): native disclosures, the first one
 * open, as in the reference.
 * No script: `<details>` toggles on click, Enter and Space by itself. Plain
 * (not async) so a story can render it with fixture strings.
 */
export function RebuildFaq({ items }: { items: readonly { id: string; q: StringProps; a: StringProps }[] }) {
  return (
    <div className="faq">
      {items.map(({ id, q, a }, i) => (
        <details key={id} open={i === 0}>
          <summary {...q} />
          <div className="a">
            <p {...a} />
          </div>
        </details>
      ))}
    </div>
  )
}
