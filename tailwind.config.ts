import type { Config } from 'tailwindcss'

/*
  The rebuild's tokens (SPEC RB-02), all under an `rb` prefix so they cannot be
  mistaken for, or collide with, the current system's: `bg-rb-surface`,
  `text-rb-fg-2`, `border-rb-line`, `text-rb-h2`, `max-w-rb-container`. The
  values live in globals.css as `--rb-*` so they switch with the theme.

  Plain `var()` colours take no opacity modifier (`bg-rb-accent/50` will not
  generate). The design's few translucent strokes use `color-mix()` in CSS.
*/
const RB_COLORS = [
  'bg',
  'surface',
  'fg',
  'fg-2',
  'muted',
  'line',
  'line-2',
  'accent',
  'accent-2',
  'accent-soft',
  'peri',
  'peri-300',
  'pink',
  'pink-ink',
  'pink-soft',
  'sky',
  'cyan',
  'ink',
  'ink-2',
  'ink-3',
  'ink-line',
  'ok',
  'warn',
  'eyebrow',
  'step-off',
  'btn',
  'btn-hover',
  'on-btn',
] as const

/* Sizes from the reference stylesheet, which the 1440px values in Appendix E are computed from. */
const RB_HEADING = { fontWeight: '400', letterSpacing: '-0.03em' }
const RB_FONT_SIZE = {
  'rb-h1': ['clamp(2.6rem, 1rem + 4.4vw, 4.9rem)', { ...RB_HEADING, lineHeight: '1.06' }],
  'rb-h1-inner': ['clamp(2.4rem, 1rem + 3.5vw, 4.1rem)', { ...RB_HEADING, lineHeight: '1.06' }],
  'rb-h2': ['clamp(2rem, 1.1rem + 2.4vw, 3.15rem)', { ...RB_HEADING, lineHeight: '1.12' }],
  'rb-h3': ['clamp(1.25rem, 1rem + .6vw, 1.55rem)', { ...RB_HEADING, letterSpacing: '-0.02em', lineHeight: '1.25' }],
  'rb-h4': ['1.05rem', { fontWeight: '500', letterSpacing: '-0.01em', lineHeight: '1.12' }],
  'rb-lead': ['clamp(1.05rem, .95rem + .35vw, 1.22rem)', { lineHeight: '1.6' }],
  'rb-eyebrow': ['11.5px', { fontWeight: '500', letterSpacing: '.16em' }],
} satisfies Record<string, [string, Record<string, string>]>

const config: Config = {
  darkMode: ['class'],
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  plugins: [require('@tailwindcss/typography'), require('tailwindcss-animate')],
  theme: {
    /*
      The page grid, from the design system (#229).

      Outside `extend` on purpose: this REPLACES Tailwind's default container,
      which stepped its max-width through every breakpoint (640, 768, ... 1536)
      and so jumped width five times while resizing. The design is fluid with
      fixed gutters: 33px either side from `lg`, 20px on a phone, content capped
      at 1374px — which is a 1440 frame minus its gutters, so the cap is the
      frame and the padding sits inside it.

      `center` is why no call site carries `mx-auto`, and the padding is why
      none carries `px-5`. A section that set its own would double the gutter.

      The gutter is `--gutter` (globals.css) rather than `padding: { lg: ... }`
      because Tailwind only emits per-screen container padding for screens
      listed in `container.screens` — and listing `lg` there would also cap the
      width at 1024px from `lg`, which is the stepping this exists to remove.
      The variable also lets full-bleed chrome outside a container share it.
    */
    container: {
      center: true,
      padding: 'var(--gutter)',
      screens: { '2xl': '1440px' },
    },
    extend: {
      /*
        The home page's scrolling band of phrases.

        Translating the whole track by exactly -50% works because the component
        renders its phrase list TWICE — at the halfway point the second copy
        sits exactly where the first started, so the reset is invisible. Any
        other distance produces a visible jump.

        25s for one pass of the phrase list — about 80px/s on the home band.
        It was 40s; Eran and Sara found that sluggish (#225) and there is no
        design value, so this is tuned by eye. Readers who ask their OS for
        reduced motion get it paused (`Marquee`); see there for the WCAG 2.2.2
        position.
      */
      /*
        Section padding, from the design rather than from the default scale.

        `3.4 Home` uses 100px top and bottom on its content sections —
        `Products Content Area` is exactly 100 + 640 content + 100 = 840. The
        Tailwind scale jumps 96 (py-24) to 112 (py-28), so neither lands on it,
        and `py-20` (80px) is what the first pass used throughout. Named rather
        than arbitrary so the next page does not re-derive it.
      */
      spacing: {
        section: '6.25rem',
        'rb-section': 'var(--rb-section)',
        'rb-nav': 'var(--rb-nav-h)',
      },
      maxWidth: {
        'rb-container': 'var(--rb-container)',
        'rb-header': 'var(--rb-header-container)',
      },
      fontFamily: {
        'rb-mono': 'var(--rb-mono)',
        // Self-hosted by next/font; the brand assets page loads it (rebuild-fonts.ts).
        'rb-dm-mono': ['var(--rb-font-dm-mono)', 'var(--rb-mono)'],
      },
      /*
        The design's background grid, as CSS rather than a 173 KB exported SVG.

        Measured off `orbs-grid-clean-editable 3`: lines at #424651, 1.2px, 23%
        opacity, spaced ~66px (verticals at x=35, 102, 168).

        The design also scatters small coloured squares at some intersections —
        #B0C2FE and #B5EDFF at 20-24px. Those are NOT reproduced: they sit at
        specific intersections rather than a repeating one, which a gradient
        cannot express. An SVG could, at background weight nobody sees. Noted
        as a deliberate loss rather than an oversight.
      */
      backgroundImage: {
        'rb-grad': 'var(--rb-grad)',
        'rb-grad-line': 'var(--rb-grad-line)',
        'grid-lines':
          'repeating-linear-gradient(to right, rgb(66 70 81 / 0.23) 0 1.2px, transparent 1.2px 66px), repeating-linear-gradient(to bottom, rgb(66 70 81 / 0.23) 0 1.2px, transparent 1.2px 66px)',
        /*
          The statement band (`Gradient Background #8`), from its layer stack.

          Bottom layer: a 2359px circle centred on the band, rotated 30deg,
          filled with a linear gradient indigo #3346F2 -> pink #DC8AE0 (at 47%)
          -> cyan #2CEDFC. The band only shows the middle of that circle, so the
          stops are re-projected onto the band's own gradient line: at 30deg a
          1440x719 box has a 1343px line against the circle's 2359, which moves
          the stops to -37.8%, 44.7% and 137.8%. Outside 0-100 is valid CSS and
          is what keeps the hues where the design has them.

          Middle: a #E9F3FF rectangle whose top edge sits two thirds of the way
          down, blurred by 400 — the pale lavender floor. A blur that size is a
          ramp, so it is drawn as one, centred on that edge.

          Top: grain. The design overlays two tiled noise images; a
          feTurbulence tile is the same texture in a few hundred bytes of CSS
          rather than two raster downloads.
        */
        'statement-band': [
          `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 .22 0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E")`,
          'linear-gradient(to bottom, rgb(233 243 255 / 0) 38%, rgb(233 243 255 / 0.55) 66%, rgb(233 243 255 / 0.95) 100%)',
          'linear-gradient(30deg, #3346f2 -37.8%, #dc8ae0 44.7%, #2cedfc 137.8%)',
        ].join(', '),
      },
      keyframes: {
        marquee: {
          from: { transform: 'translateX(0)' },
          to: { transform: 'translateX(-50%)' },
        },
      },
      animation: {
        marquee: 'marquee 22s linear infinite',
        /*
          The venue logo strip (#275). Same keyframes, slower: one copy of the
          nine marks is about 1900px, so this is roughly 35px a second — slow
          enough to read a mark as it passes, which is what the strip is for.
        */
        'marquee-slow': 'marquee 55s linear infinite',
      },
      borderRadius: {
        lg: 'var(--radius)',
        md: 'calc(var(--radius) - 2px)',
        sm: 'calc(var(--radius) - 4px)',
      },
      colors: {
        rb: Object.fromEntries(RB_COLORS.map((name) => [name, `var(--rb-${name})`])),
        // Literal palette ladders
        neutral: {
          100: 'var(--color-neutral-100)',
          200: 'var(--color-neutral-200)',
          300: 'var(--color-neutral-300)',
          400: 'var(--color-neutral-400)',
          500: 'var(--color-neutral-500)',
          600: 'var(--color-neutral-600)',
          700: 'var(--color-neutral-700)',
          900: 'var(--color-neutral-900)',
        },
        periwinkle: {
          100: 'var(--color-periwinkle-100)',
          200: 'var(--color-periwinkle-200)',
          300: 'var(--color-periwinkle-300)',
          400: 'var(--color-periwinkle-400)',
          500: 'var(--color-periwinkle-500)',
          600: 'var(--color-periwinkle-600)',
          700: 'var(--color-periwinkle-700)',
        },
        pink: {
          100: 'var(--color-pink-100)',
          200: 'var(--color-pink-200)',
          300: 'var(--color-pink-300)',
          400: 'var(--color-pink-400)',
          500: 'var(--color-pink-500)',
          600: 'var(--color-pink-600)',
          700: 'var(--color-pink-700)',
        },
        cyan: {
          100: 'var(--color-cyan-100)',
          200: 'var(--color-cyan-200)',
          300: 'var(--color-cyan-300)',
          400: 'var(--color-cyan-400)',
          500: 'var(--color-cyan-500)',
          600: 'var(--color-cyan-600)',
          700: 'var(--color-cyan-700)',
        },
        lilac: {
          100: 'var(--color-lilac-100)',
          200: 'var(--color-lilac-200)',
          300: 'var(--color-lilac-300)',
          400: 'var(--color-lilac-400)',
          500: 'var(--color-lilac-500)',
          600: 'var(--color-lilac-600)',
          700: 'var(--color-lilac-700)',
        },
        indigo: {
          100: 'var(--color-indigo-100)',
          200: 'var(--color-indigo-200)',
          300: 'var(--color-indigo-300)',
          400: 'var(--color-indigo-400)',
          500: 'var(--color-indigo-500)',
          600: 'var(--color-indigo-600)',
          700: 'var(--color-indigo-700)',
        },
        coral: {
          100: 'var(--color-coral-100)',
          200: 'var(--color-coral-200)',
          300: 'var(--color-coral-300)',
          400: 'var(--color-coral-400)',
          500: 'var(--color-coral-500)',
          600: 'var(--color-coral-600)',
          700: 'var(--color-coral-700)',
        },

        // Semantic aliases
        bg: 'var(--color-bg)',
        surface: 'var(--color-surface)',
        fg: 'var(--color-fg)',
        'fg-muted': 'var(--color-fg-muted)',
        'accent-primary': 'var(--color-accent-primary)',
        'accent-primary-hover': 'var(--color-accent-primary-hover)',
        'accent-pink': 'var(--color-accent-pink)',
        'accent-cyan': 'var(--color-accent-cyan)',
        'card-fill': 'var(--color-card-fill)',
        link: 'var(--color-link)',

        // shadcn shims — keep the DEFAULT/foreground nested shape so existing
        // shadcn components continue to resolve. These now route through the
        // new semantic tokens via the CSS variable shims in globals.css.
        background: 'var(--background)',
        foreground: 'var(--foreground)',
        card: {
          DEFAULT: 'var(--card)',
          foreground: 'var(--card-foreground)',
        },
        popover: {
          DEFAULT: 'var(--popover)',
          foreground: 'var(--popover-foreground)',
        },
        primary: {
          DEFAULT: 'var(--primary)',
          foreground: 'var(--primary-foreground)',
        },
        secondary: {
          DEFAULT: 'var(--secondary)',
          foreground: 'var(--secondary-foreground)',
        },
        muted: {
          DEFAULT: 'var(--muted)',
          foreground: 'var(--muted-foreground)',
        },
        accent: {
          DEFAULT: 'var(--accent)',
          foreground: 'var(--accent-foreground)',
        },
        destructive: {
          DEFAULT: 'var(--destructive)',
          foreground: 'var(--destructive-foreground)',
        },
        border: 'var(--color-border)',
        'control-border': 'var(--color-control-border)',
        input: 'var(--input)',
        ring: 'var(--ring)',
      },
      fontSize: {
        ...RB_FONT_SIZE,
        h1: ['var(--font-size-h1)', { lineHeight: 'var(--line-height-h1)', letterSpacing: 'var(--tracking-tight)' }],
        h2: ['var(--font-size-h2)', { lineHeight: 'var(--line-height-h2)', letterSpacing: 'var(--tracking-tight)' }],
        h3: ['var(--font-size-h3)', { lineHeight: 'var(--line-height-h3)', letterSpacing: 'var(--tracking-tight)' }],
        h4: ['var(--font-size-h4)', { lineHeight: 'var(--line-height-h4)', letterSpacing: 'var(--tracking-tight)' }],
        h5: ['var(--font-size-h5)', { lineHeight: 'var(--line-height-h5)', letterSpacing: 'var(--tracking-wider)' }],
        p: ['var(--font-size-p)', { lineHeight: 'var(--line-height-p)' }],
        detail: [
          'var(--font-size-detail)',
          { lineHeight: 'var(--line-height-detail)', letterSpacing: 'var(--tracking-wide)' },
        ],
        field: ['var(--font-size-field)', { lineHeight: 'var(--line-height-field)' }],
      },
    },
  },
}
export default config
