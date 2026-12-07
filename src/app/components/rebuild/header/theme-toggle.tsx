'use client'

import { useTheme } from 'next-themes'

/**
 * One click switches between light and dark; the first visit follows the OS
 * (`defaultTheme="system"` in `RootShell`).
 *
 * Everything that depends on the theme is chosen by CSS off the `dark` class
 * next-themes sets on <html> before first paint, so the server render is right
 * without waiting for hydration: the glyph (a moon in light, a sun in dark, the
 * theme a click goes to) and the accessible name. The name is the button's
 * visually hidden text rather than an `aria-label`, because `display: none`
 * takes the wrong one out of the accessibility tree and an attribute cannot be
 * switched by CSS.
 *
 * The direction of a click is read from the same class for the same reason:
 * `resolvedTheme` is unknown until mount.
 */
export function ThemeToggle({ toDark, toLight }: { toDark: string; toLight: string }) {
  const { setTheme } = useTheme()

  return (
    <button
      type="button"
      onClick={() => setTheme(document.documentElement.classList.contains('dark') ? 'light' : 'dark')}
      className="rb-theme relative flex size-9 shrink-0 items-center justify-center text-rb-fg transition-colors duration-150 hover:text-rb-accent [@media(max-width:75em)]:size-11"
    >
      <span className="sr-only dark:hidden">{toDark}</span>
      <span className="sr-only hidden dark:inline">{toLight}</span>
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        className="size-5 dark:hidden"
      >
        <path d="M20 14.5A8.5 8.5 0 019.5 4 8.5 8.5 0 1020 14.5z" />
      </svg>
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        aria-hidden="true"
        className="hidden size-5 dark:block"
      >
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2.5v2M12 19.5v2M4.6 4.6l1.4 1.4M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4L6 18M18 6l1.4-1.4" />
      </svg>
    </button>
  )
}
