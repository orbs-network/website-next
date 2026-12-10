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
  swap: { attrs: { ...round, ...join }, body: <path d="M4 8h14l-3.5-3.5M20 16H6l3.5 3.5" /> },
  bank: { attrs: { ...round, ...join }, body: <path d="M3 9l9-5 9 5M5 10v8M10 10v8M14 10v8M19 10v8M3 20.5h18" /> },
  ai: {
    attrs: { ...join, strokeWidth: 1.5 },
    body: (
      <>
        <path d="M11 3l1.8 5.2L18 10l-5.2 1.8L11 17l-1.8-5.2L4 10l5.2-1.8z" />
        <path d="M18.5 14.5l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8z" />
      </>
    ),
  },
  coins: {
    body: (
      <>
        <ellipse cx="12" cy="6" rx="7" ry="3" />
        <path d="M5 6v6c0 1.7 3.1 3 7 3s7-1.3 7-3V6M5 12v6c0 1.7 3.1 3 7 3s7-1.3 7-3v-6" />
      </>
    ),
  },
  book: {
    attrs: join,
    body: (
      <>
        <path d="M5 4h11a3 3 0 013 3v13H8a3 3 0 01-3-3z" />
        <path d="M5 17a3 3 0 013-3h11" />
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

/**
 * The dSPOT product mark: `.pmark` in the eyebrow, `.pmark.pm-dspot` in the
 * Overview map, which sizes each mark by its class.
 */
export function SpotMark({ className = 'pmark' }: { className?: string }) {
  return (
    <svg className={className} viewBox="22 10.5 126 140.5" fill="currentColor" aria-hidden="true" focusable="false">
      <path d="M94.9934 80.8565C95.022 78.2919 96.737 77.4625 98.8367 78.9599L146.176 113.223C148.295 114.737 148.256 117.125 146.147 118.511L98.5493 150.081C96.4396 151.468 94.7468 150.534 94.7419 148.007L94.9934 80.8565Z" />
      <path d="M34.9383 80.8566C34.9668 78.2919 36.6818 77.4625 38.7816 78.9599L86.1213 113.223C88.2398 114.737 88.2012 117.125 86.0915 118.511L38.4941 150.081C36.3844 151.468 34.6916 150.534 34.6868 148.007L34.9383 80.8566Z" />
      <path d="M74.8347 80.6044C74.8061 83.169 73.0911 83.9984 70.9914 82.5011L23.6516 48.2376C21.5331 46.7235 21.5718 44.336 23.6815 42.9495L71.2789 11.3797C73.3885 9.99316 75.0813 10.9267 75.0862 13.4538L74.8347 80.6044Z" />
      <path d="M134.89 80.6044C134.861 83.169 133.146 83.9984 131.047 82.5011L83.7068 48.2376C81.5883 46.7235 81.627 44.336 83.7366 42.9495L131.334 11.3797C133.444 9.99316 135.136 10.9267 135.141 13.4538L134.89 80.6044Z" />
    </svg>
  )
}

/** The Execution Services mark in the eyebrow (the reference's `.pmark.pm-es`). */
export function ExecutionMark() {
  return (
    <svg
      className="pmark pm-es"
      viewBox="13.4 4.5 145.2 163.0"
      fill="currentColor"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M157.597 120.473C157.578 123.039 155.867 123.875 153.762 122.385L106.308 88.285C104.185 86.7782 104.214 84.3899 106.318 82.9952L153.783 51.2415C155.887 49.8468 157.583 50.7744 157.597 53.3022L157.597 120.473Z" />
      <path d="M91.9439 165.241C89.7126 166.508 88.133 165.443 88.3711 162.876L94.1753 104.73C94.4184 102.137 96.5017 100.969 98.7614 102.094L149.993 127.322C152.253 128.447 152.298 130.379 150.116 131.656L91.9439 165.241Z" />
      <path d="M20.347 130.768C18.1347 129.469 18.2665 127.569 20.6093 126.491L73.8672 102.445C76.2338 101.359 78.2873 102.579 78.4433 105.098L82.2104 162.081C82.3663 164.6 80.7151 165.605 78.5188 164.354L20.347 130.768Z" />
      <path d="M14.4032 51.5268C14.4221 48.9613 16.1335 48.1254 18.2382 49.6155L65.6918 83.715C67.8154 85.2218 67.7857 87.6101 65.6818 89.0048L18.2171 120.759C16.1132 122.153 14.4175 121.226 14.4031 118.698L14.4032 51.5268Z" />
      <path d="M80.0561 6.75879C82.2874 5.49245 83.867 6.55659 83.6289 9.12436L77.8247 67.2702C77.5816 69.8626 75.4983 71.0311 73.2386 69.9064L22.0067 44.6776C19.7469 43.553 19.7024 41.6206 21.8844 40.3443L80.0561 6.75879Z" />
      <path d="M151.653 41.232C153.865 42.5311 153.734 44.4312 151.391 45.5089L98.1328 69.5552C95.7662 70.6408 93.7127 69.4209 93.5567 66.9016L89.7896 9.91907C89.6337 7.39974 91.2849 6.39498 93.4812 7.64647L151.653 41.232Z" />
    </svg>
  )
}

/** The Orbs Agentic mark in the eyebrow (the reference's `.pmark.pm-agentic`). */
export function AgenticMark() {
  return (
    <svg
      className="pmark pm-agentic"
      viewBox="2.8 5.8 178.5 172.3"
      fill="currentColor"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M109.612 111.117C107.046 111.098 106.21 109.387 107.7 107.282L141.8 59.8282C143.307 57.7046 145.695 57.7343 147.09 59.8382L178.843 107.303C180.238 109.407 179.311 111.103 176.783 111.117L109.612 111.117Z" />
      <path d="M84.2505 116.811C82.9841 114.579 84.0483 113 86.6161 113.238L144.762 119.042C147.354 119.285 148.523 121.368 147.398 123.628L122.169 174.86C121.045 177.12 119.112 177.164 117.836 174.982L84.2505 116.811Z" />
      <path d="M66.6387 97.6937C67.9379 95.4814 69.8379 95.6131 70.9156 97.956L94.9619 151.214C96.0476 153.581 94.8277 155.634 92.3083 155.79L35.3258 159.557C32.8065 159.713 31.8017 158.062 33.0532 155.865L66.6387 97.6937Z" />
      <path d="M74.3882 72.8831C76.9537 72.9021 77.7896 74.6135 76.2996 76.7182L42.2 124.172C40.6933 126.295 38.3049 126.266 36.9102 124.162L5.15652 76.6971C3.76182 74.5932 4.68945 72.8975 7.21726 72.8831L74.3882 72.8831Z" />
      <path d="M99.7495 67.1894C101.016 69.4207 99.9517 71.0003 97.3839 70.7622L39.2381 64.958C36.6457 64.7149 35.4772 62.6316 36.6019 60.3719L61.8307 9.14C62.9553 6.88023 64.8877 6.83569 66.1641 9.01767L99.7495 67.1894Z" />
      <path d="M117.361 86.3063C116.062 88.5186 114.162 88.3869 113.084 86.044L89.0381 32.7861C87.9524 30.4195 89.1723 28.366 91.6917 28.2101L148.674 24.4429C151.194 24.287 152.198 25.9382 150.947 28.1345L117.361 86.3063Z" />
    </svg>
  )
}
