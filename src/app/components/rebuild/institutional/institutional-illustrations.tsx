import type { CSSProperties } from 'react'

/**
 * The Institutional hero's routing mesh (`.r21-ihub`), transcribed from the
 * reference. Decoration beside text that says the same (`aria-hidden` on its
 * container). The product cards' pictures are shared with dSPOT, in
 * `../dspot/product-cards.tsx`.
 *
 * Coordinates are the reference's. The page's CSS styles and animates the
 * parts by class: the order runs along the lit route, node by node.
 */

const AXES = [130, 250, 370, 490, 610, 730] as const

type Segment = readonly [number, number, number, number]

const MESH: readonly Segment[] = [
  [183.3, 246.7, 343.3, 246.7],
  [343.3, 246.7, 423.3, 393.3],
  [343.3, 246.7, 263.3, 393.3],
  [343.3, 246.7, 503.3, 246.7],
  [503.3, 246.7, 583.3, 393.3],
  [503.3, 246.7, 423.3, 393.3],
  [503.3, 246.7, 663.3, 246.7],
  [663.3, 246.7, 583.3, 393.3],
  [263.3, 393.3, 183.3, 540],
  [263.3, 393.3, 423.3, 393.3],
  [423.3, 393.3, 503.3, 540],
  [423.3, 393.3, 343.3, 540],
  [423.3, 393.3, 583.3, 393.3],
  [583.3, 393.3, 663.3, 540],
  [583.3, 393.3, 503.3, 540],
  [183.3, 540, 263.3, 686.7],
  [183.3, 540, 343.3, 540],
  [343.3, 540, 263.3, 686.7],
  [343.3, 540, 503.3, 540],
  [503.3, 540, 583.3, 686.7],
  [503.3, 540, 423.3, 686.7],
  [503.3, 540, 663.3, 540],
  [663.3, 540, 583.3, 686.7],
  [263.3, 686.7, 423.3, 686.7],
]

type Point = readonly [number, number]

/** The mesh's other nodes, unlit. */
const NODES: readonly Point[] = [
  [343.3, 246.7],
  [503.3, 246.7],
  [663.3, 246.7],
  [423.3, 393.3],
  [583.3, 393.3],
  [183.3, 540],
  [503.3, 540],
  [663.3, 540],
  [263.3, 686.7],
]

/** The lit route, in the order the packet runs it. */
const ROUTE: readonly Point[] = [
  [183.3, 246.7],
  [263.3, 393.3],
  [343.3, 540],
  [423.3, 686.7],
  [583.3, 686.7],
]

/** The hero's routing mesh: an order finds its route across the venues. */
export function HubArt() {
  return (
    <svg className="r21-ihub-svg" viewBox="121 160 618 640" fill="none" focusable="false">
      {AXES.map((x) => (
        <line key={x} className="ih-ax" x1={x} y1="160" x2={x} y2="800" />
      ))}
      <g className="ih-mesh">
        {MESH.map(([x1, y1, x2, y2]) => (
          <line key={`${x1},${y1},${x2},${y2}`} x1={x1} y1={y1} x2={x2} y2={y2} />
        ))}
      </g>
      <polyline className="ih-route" points={ROUTE.map(([x, y]) => `${x},${y}`).join(' ')} />
      <g className="ih-nd">
        {NODES.map(([cx, cy]) => (
          <circle key={`${cx},${cy}`} cx={cx} cy={cy} r="2.7" />
        ))}
      </g>
      <g className="ih-nd ih-on">
        {ROUTE.map(([cx, cy], i) => (
          <circle key={`${cx},${cy}`} cx={cx} cy={cy} r="3.2" style={{ '--i': i } as CSSProperties} />
        ))}
      </g>
      <circle className="ih-pk" cx={ROUTE[0][0]} cy={ROUTE[0][1]} r="4" />
    </svg>
  )
}
