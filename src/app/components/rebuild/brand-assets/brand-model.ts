/**
 * The data behind the rebuilt Brand assets page (SPEC RB-18), from the
 * reference's markup and script: which file the logo picker offers, the
 * swatches and gradients, the product downloads, and the orbit in the hero.
 * Copy is the catalog's (`rb.brand-assets`); this holds what is not copy.
 */

/**
 * The downloads, served byte for byte as the brand team published them.
 * `scripts/optimize-images.mjs` skips this directory; do not run anything
 * else over it either.
 */
export const BRAND_DIR = '/marketing/brand-assets'

/** The partner logos in the hero's orbit: page images, not downloads. */
export const PARTNER_DIR = '/rebuild/brand-assets/partners'

export const brandFile = (name: string) => `${BRAND_DIR}/${name}`

export const LOGO_LAYOUTS = ['horizontal', 'stacked', 'mark'] as const
export const LOGO_BACKGROUNDS = ['light', 'dark'] as const
export const LOGO_STYLES = ['colour', 'mono'] as const

export type LogoLayout = (typeof LOGO_LAYOUTS)[number]
export type LogoBackground = (typeof LOGO_BACKGROUNDS)[number]
export type LogoStyle = (typeof LOGO_STYLES)[number]

export interface LogoChoice {
  layout: LogoLayout
  bg: LogoBackground
  style: LogoStyle
}

/** What the picker shows first: the reference's buttons marked `on`. */
export const DEFAULT_LOGO: LogoChoice = { layout: 'horizontal', bg: 'light', style: 'colour' }

/**
 * The file the picker offers for a choice, without its extension (reference
 * `file()`): the colour mark is one file for both backgrounds; mono is black
 * on light and white on dark.
 */
export function logoFile({ layout, bg, style }: LogoChoice): string {
  const light = bg === 'light'
  if (layout === 'mark') return `orbs-mark-${style === 'colour' ? 'color' : light ? 'black' : 'white'}`
  const variant = style === 'colour' ? (light ? 'color-light' : 'color-dark') : light ? 'black' : 'white'
  return `orbs-logo-${layout}-${variant}`
}

/** How wide the preview draws each layout (reference `sync()`). */
export const PREVIEW_WIDTH: Record<LogoLayout, string> = {
  horizontal: 'min(400px,68%)',
  stacked: 'min(230px,50%)',
  mark: 'min(150px,36%)',
}

export const ALL_LOGOS = brandFile('orbs-logos.zip')

export interface ProductDownloads {
  id: 'perps' | 'spot'
  name: string
  logo: string
  logoWhite: string
  downloads: { key: 'logoSvg' | 'logoPng' | 'markSvg' | 'markPng'; href: string }[]
}

const product = (id: ProductDownloads['id'], name: string, file: string): ProductDownloads => ({
  id,
  name,
  logo: brandFile(`${file}-logo.svg`),
  logoWhite: brandFile(`${file}-logo-white.svg`),
  downloads: [
    { key: 'logoSvg', href: brandFile(`${file}-logo.svg`) },
    { key: 'logoPng', href: brandFile(`${file}-logo.png`) },
    { key: 'markSvg', href: brandFile(`${file}-icon.svg`) },
    { key: 'markPng', href: brandFile(`${file}-icon.png`) },
  ],
})

export const PRODUCTS: readonly ProductDownloads[] = [
  product('perps', 'dPERPS', 'dperps'),
  product('spot', 'dSPOT', 'dspot'),
]

/**
 * Every file the page links or shows from `BRAND_DIR`: each picker choice in
 * both formats, the zip, and the product files. A test holds each to a file
 * on disk.
 */
export function brandHrefs(): string[] {
  const picker = LOGO_LAYOUTS.flatMap((layout) =>
    LOGO_BACKGROUNDS.flatMap((bg) =>
      LOGO_STYLES.flatMap((style) => {
        const f = brandFile(logoFile({ layout, bg, style }))
        return [`${f}.svg`, `${f}.png`]
      })
    )
  )
  const products = PRODUCTS.flatMap((p) => [p.logo, p.logoWhite, ...p.downloads.map((d) => d.href)])
  const shown = ['orbs-logo-horizontal-color-dark.svg', 'orbs-logo-stacked-color-light.svg', 'orbs-mark-color.svg']
  const icons = ['dspot-icon.svg', 'dperps-icon.svg']
  return [...new Set([...picker, ALL_LOGOS, ...products, ...[...shown, ...icons].map(brandFile)])]
}

export type SwatchId = 'dark' | 'light' | 'cyan' | 'periwinkle' | 'pink' | 'lilac' | 'coral' | 'indigo'

export interface Swatch {
  id: SwatchId
  hex: string
}

export const CORE_SWATCHES: readonly Swatch[] = [
  { id: 'dark', hex: '#121214' },
  { id: 'light', hex: '#F6F6F6' },
]
export const PRIMARY_SWATCHES: readonly Swatch[] = [
  { id: 'cyan', hex: '#2CEDFC' },
  { id: 'periwinkle', hex: '#7A89E9' },
  { id: 'pink', hex: '#DC8AE0' },
]
export const SECONDARY_SWATCHES: readonly Swatch[] = [
  { id: 'lilac', hex: '#A17AE9' },
  { id: 'coral', hex: '#FFADAE' },
  { id: 'indigo', hex: '#3346F2' },
]

export type GradientId = 'cyanPeriwinklePink' | 'cyanPeriwinkle' | 'cyanPink' | 'pinkPeriwinkle'

/** The gradient set; clicking one copies `css` plus a semicolon. */
export const GRADIENTS: readonly { id: GradientId; css: string }[] = [
  { id: 'cyanPeriwinklePink', css: 'linear-gradient(90deg, #2CEDFC, #7A89E9, #DC8AE0, #7A89E9, #2CEDFC)' },
  { id: 'cyanPeriwinkle', css: 'linear-gradient(90deg, #2CEDFC, #7A89E9, #2CEDFC)' },
  { id: 'cyanPink', css: 'linear-gradient(90deg, #2CEDFC, #DC8AE0, #2CEDFC)' },
  { id: 'pinkPeriwinkle', css: 'linear-gradient(90deg, #DC8AE0, #7A89E9, #DC8AE0)' },
]

/** The sections in the order of the contents list; each is an anchor. */
export const SECTIONS = [
  'logo',
  'clearspace',
  'usage',
  'colour',
  'type',
  'messaging',
  'visual',
  'products',
  'permission',
] as const

export type SectionId = (typeof SECTIONS)[number]

/** How far below the top a jump from the contents list lands (reference: 88px). */
export const JUMP_OFFSET = 88
/** The section whose top is above this line (px from the viewport top) is current (reference). */
export const CURRENT_LINE = 200

/**
 * The orbit: three rings of partner logos round the sphere (reference script).
 * `r` is the ring's radius as a share of the system's width; `speed` is the
 * reference's degrees per second (its `sp * 6`), negative anticlockwise; `off`
 * is the first logo's angle, the others 120 degrees on.
 */
export interface OrbitRing {
  r: number
  speed: number
  off: number
  partners: readonly string[]
}

export const ORBIT_RINGS: readonly OrbitRing[] = [
  { r: 0.3, speed: 5.4, off: 20, partners: ['pancakeswap', 'sushiswap', 'quickswap'] },
  { r: 0.385, speed: -3.72, off: 75, partners: ['thena', 'spookyswap', 'defizoo'] },
  { r: 0.465, speed: 2.52, off: 140, partners: ['carbon', 'tradingview', 'swapx'] },
]

/** The two dots riding the outer rings at the rings' speeds. */
export const ORBIT_DOTS: readonly { ring: 1 | 2; angle: number; size: number }[] = [
  { ring: 1, angle: 135, size: 5 },
  { ring: 2, angle: 80, size: 5 },
]

/** One turn, in seconds, at `speed` degrees a second: a CSS duration. */
export const turnSeconds = (speed: number) => `${+(360 / Math.abs(speed)).toFixed(3)}s`
