import type { ReactNode, SVGProps } from 'react'

/**
 * The rebuilt product pages' line icons, from the reference's sprite (`#i-kol`
 * and friends), inlined: a sprite would need a hidden `<svg>` of symbols on
 * every page. Each keeps the symbol's own stroke attributes.
 */

type IconSpec = { attrs?: SVGProps<SVGSVGElement>; body: ReactNode }

const round = { strokeLinecap: 'round' } as const
const join = { strokeLinejoin: 'round' } as const

const ICONS = {
  kol: {
    attrs: round,
    body: (
      <>
        <circle cx="9" cy="8" r="3" />
        <path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6" />
        <circle cx="17" cy="9" r="2.4" />
        <path d="M15.8 14.1c2.9.3 5.2 2.7 5.2 5.9" />
      </>
    ),
  },
  agent: {
    attrs: { ...round, ...join },
    body: (
      <>
        <rect x="5" y="8" width="14" height="11" />
        <path d="M12 4v4M9.5 13h.01M14.5 13h.01M9.5 16h5" />
      </>
    ),
  },
  dex: {
    body: (
      <>
        <circle cx="8.5" cy="12" r="5" />
        <circle cx="15.5" cy="12" r="5" />
      </>
    ),
  },
  app: {
    attrs: round,
    body: (
      <>
        <rect x="7" y="3" width="10" height="18" />
        <path d="M11 17.5h2" />
        <path d="M10 8l1.5 1.5L14 7" />
      </>
    ),
  },
  eye: {
    body: (
      <>
        <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" />
        <circle cx="12" cy="12" r="3" />
      </>
    ),
  },
  bolt: { attrs: join, body: <path d="M13 3L5 14h6l-1 7 8-11h-6z" /> },
  layers: {
    attrs: join,
    body: (
      <>
        <path d="M12 3l9 5-9 5-9-5z" />
        <path d="M3 13l9 5 9-5" />
      </>
    ),
  },
  globe: {
    body: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M3 12h18M12 3c3 3.2 3 14.8 0 18M12 3c-3 3.2-3 14.8 0 18" />
      </>
    ),
  },
  shield: {
    attrs: join,
    body: (
      <>
        <path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z" />
        <path d="M9 12l2 2 4-4" />
      </>
    ),
  },
  check: { attrs: { ...round, ...join, strokeWidth: 1.8 }, body: <path d="M5 12.5l4.5 4.5L19 7" /> },
  brush: {
    attrs: { ...round, ...join },
    body: (
      <>
        <path d="M14 4l6 6-8 8H6v-6z" />
        <path d="M12 6l6 6" />
      </>
    ),
  },
  code: { attrs: { ...round, ...join }, body: <path d="M8 6l-6 6 6 6M16 6l6 6-6 6" /> },
  arrow: { attrs: { ...round, ...join }, body: <path d="M5 12h14M13 6l6 6-6 6" /> },
  gas: {
    attrs: { ...round, ...join },
    body: <path d="M4 20V5h10v15M3 20.5h12M14 9h2a2 2 0 012 2v5a1.5 1.5 0 003 0V8l-3-3M7 8.5h4" />,
  },
  wallet: {
    attrs: join,
    body: (
      <>
        <rect x="3" y="6" width="18" height="13" />
        <path d="M3 10h18M15.5 14.5h2.5" />
      </>
    ),
  },
  cancel: {
    attrs: round,
    body: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M9 9l6 6M15 9l-6 6" />
      </>
    ),
  },
  key: {
    attrs: round,
    body: (
      <>
        <circle cx="8" cy="15" r="4" />
        <path d="M11 12l9-9M17 6l3 3M14.5 8.5l2 2" />
      </>
    ),
  },
} satisfies Record<string, IconSpec>

export type IconName = keyof typeof ICONS

export function Icon({ name }: { name: IconName }) {
  const icon: IconSpec = ICONS[name]
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" {...icon.attrs}>
      {icon.body}
    </svg>
  )
}

/** The dPERPS product mark in the eyebrow (the reference's `.pmark.pm-dperps`). */
export function PerpsMark() {
  return (
    <svg className="pmark pm-dperps" viewBox="4.5 31 128 103" fill="currentColor" aria-hidden="true" focusable="false">
      <path d="M7.15427 79.7042C4.85034 79.6785 4.10525 78.1378 5.4504 76.2515L36.2309 33.724C37.591 31.8209 39.7358 31.8556 40.9814 33.7508L69.342 76.5098C70.5876 78.405 69.7489 79.9257 67.4787 79.9301L7.15427 79.7042Z" />
      <path d="M7.15427 133.655C4.85034 133.63 4.10525 132.089 5.4504 130.203L36.2309 87.6752C37.591 85.7721 39.7358 85.8068 40.9814 87.702L69.342 130.461C70.5876 132.356 69.7489 133.877 67.4787 133.881L7.15427 133.655Z" />
      <path d="M129.889 31.2771C132.193 31.2953 132.943 32.8336 131.604 34.7242L100.96 77.3504C99.6057 79.2579 97.4608 79.2301 96.2091 77.3389L67.7114 34.6713C66.4598 32.7801 67.2935 31.2567 69.5637 31.245L129.889 31.2771Z" />
      <path d="M129.889 85.2224C132.193 85.2406 132.943 86.7789 131.604 88.6695L100.96 131.296C99.6057 133.203 97.4608 133.175 96.2091 131.284L67.7114 88.6166C66.4598 86.7254 67.2935 85.202 69.5637 85.1903L129.889 85.2224Z" />
    </svg>
  )
}

/** The dSPOT product mark in the eyebrow (the reference's `.pmark`). */
export function SpotMark() {
  return (
    <svg className="pmark" viewBox="22 10.5 126 140.5" fill="currentColor" aria-hidden="true" focusable="false">
      <path d="M94.9934 80.8565C95.022 78.2919 96.737 77.4625 98.8367 78.9599L146.176 113.223C148.295 114.737 148.256 117.125 146.147 118.511L98.5493 150.081C96.4396 151.468 94.7468 150.534 94.7419 148.007L94.9934 80.8565Z" />
      <path d="M34.9383 80.8566C34.9668 78.2919 36.6818 77.4625 38.7816 78.9599L86.1213 113.223C88.2398 114.737 88.2012 117.125 86.0915 118.511L38.4941 150.081C36.3844 151.468 34.6916 150.534 34.6868 148.007L34.9383 80.8566Z" />
      <path d="M74.8347 80.6044C74.8061 83.169 73.0911 83.9984 70.9914 82.5011L23.6516 48.2376C21.5331 46.7235 21.5718 44.336 23.6815 42.9495L71.2789 11.3797C73.3885 9.99316 75.0813 10.9267 75.0862 13.4538L74.8347 80.6044Z" />
      <path d="M134.89 80.6044C134.861 83.169 133.146 83.9984 131.047 82.5011L83.7068 48.2376C81.5883 46.7235 81.627 44.336 83.7366 42.9495L131.334 11.3797C133.444 9.99316 135.136 10.9267 135.141 13.4538L134.89 80.6044Z" />
    </svg>
  )
}
