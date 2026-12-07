import type { StringProps } from './perps-hero-screen'

/**
 * The dPERPS FAQ: native disclosures, the first one open, as in the reference.
 * No script: `<details>` toggles on click, Enter and Space by itself. Plain
 * (not async) so a story can render it with fixture strings.
 */
export function DperpsFaq({ items }: { items: readonly { id: string; q: StringProps; a: StringProps }[] }) {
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
