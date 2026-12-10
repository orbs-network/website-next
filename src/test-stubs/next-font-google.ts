/**
 * `next/font/google` for the node tests (vitest.config.ts). The real loaders
 * only work inside the Next compiler, so a module that loads a font throws on
 * import anywhere else, and with it everything that imports that module (the
 * marketing registry, through the Brand assets page). Here a font is only its
 * class names, which is all a page does with one.
 */
type FontOptions = { variable?: string }

const font = ({ variable }: FontOptions = {}) => ({
  className: 'next-font',
  variable: variable ? `next-font${variable}` : '',
  style: { fontFamily: 'next-font' },
})

export const DM_Mono = font
export const Montserrat = font
