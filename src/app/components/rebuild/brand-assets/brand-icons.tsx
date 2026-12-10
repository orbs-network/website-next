/** The Brand assets page's line icons, as the reference draws them. All decoration. */

const ARROW = {
  className: 'arr',
  viewBox: '0 0 14 13',
  fill: 'none',
  stroke: 'currentColor',
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': true,
} as const

const LINE = {
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': true,
} as const

export function DownloadArrow() {
  return (
    <svg {...ARROW}>
      <path d="M7 1v8M3.5 6L7 9.5 10.5 6M1 12h12" />
    </svg>
  )
}

export function RightArrow() {
  return (
    <svg {...ARROW}>
      <path d="M1 6.5H13M8.5 11L13 6.5L8.5 2" />
    </svg>
  )
}

export function NextArrow() {
  return (
    <svg {...ARROW} className={undefined}>
      <path d="M1 6.5h12M8.5 2l4.5 4.5L8.5 11" />
    </svg>
  )
}

export function CopyIcon() {
  return (
    <svg {...LINE}>
      <rect x="9" y="9" width="11" height="11" rx="1" />
      <path d="M5 15V5a1 1 0 011-1h10" />
    </svg>
  )
}

/** The rail's hide (`dir="hide"`) and show buttons. */
export function RailIcon({ dir }: { dir: 'hide' | 'show' }) {
  return (
    <svg width="14" height="14" {...LINE}>
      <path d={dir === 'hide' ? 'M19 12H7M12 6l-6 6 6 6M3 5v14' : 'M7 12h12M14 6l6 6-6 6M3 5v14'} />
    </svg>
  )
}
