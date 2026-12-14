'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { cn } from '@/lib/utils'
import { isCurrentPage } from './nav-model'

export type HeaderLink = {
  href: string
  label: ReactNode
  lang?: 'en'
  external: boolean
  /** Internal links: the page key `isCurrentPage` compares against. */
  match?: string
  arrowInCopy?: true
}

export type HeaderGroup = { key: string; label: string; lang?: 'en'; links: HeaderLink[] }

/**
 * The reference switches to the burger at 1200px and below. Written in em
 * (75em = 1200px at the default 16px) so that a reader who enlarges the
 * browser's text size gets the burger sooner, rather than menus that no longer
 * fit the bar. Media-query em follows the browser setting, not the page's CSS.
 * Desktop is the exact complement of the burger query: a `min-width` one step
 * above would leave a sliver (1801.5px at a 24px default) where neither shows.
 * The classes use the same queries as arbitrary `[@media...]:` variants:
 * Tailwind's `min-[]`/`max-[]` refuse em while the screens are in px.
 */
const DESKTOP = 'not all and (max-width: 75em)'
const isDesktop = () => window.matchMedia(DESKTOP).matches

/** Hover intent, from the reference: open after 90ms, close 140ms after leaving. */
const HOVER_OPEN_MS = 90
const HOVER_CLOSE_MS = 140

/**
 * The bar's row: logo, menus, utilities, call to action and burger.
 *
 * One `<nav>` is both the desktop dropdown bar and, at 1200px and below, the
 * mobile panel, as in the reference, so the two cannot list different things.
 *
 * Any change of path closes everything, including Back to the page a menu
 * was opened on; following a link to the page already showing closes it too.
 *
 * Keyboard (SPEC RB-03): the group buttons are native buttons, so Enter and
 * Space open them; Escape closes whatever is open and returns focus to the
 * control that opened it.
 *
 * The mobile panel covers the page, so while it is open the page behind is
 * inert and does not scroll, focus starts inside the panel, and Tab from the
 * burger (last in the bar) wraps back to it.
 */
export function HeaderNav({
  groups,
  ecosystem,
  cta,
  labels,
  logo,
  utilities,
}: {
  groups: HeaderGroup[]
  ecosystem: HeaderLink
  cta: { href: string; label: string; lang?: 'en' }
  labels: { main: string; openMenu: string }
  logo: ReactNode
  utilities: ReactNode
}) {
  const pathname = usePathname()
  const [menuOpen, setMenuOpen] = useState(false)
  const [openGroup, showGroup] = useState<string | null>(null)
  const [path, setPath] = useState(pathname)
  if (path !== pathname) {
    // Reset during render, not in an effect, so the new page never paints with a menu open.
    setPath(pathname)
    setMenuOpen(false)
    showGroup(null)
  }
  const nav = useRef<HTMLElement>(null)
  const burger = useRef<HTMLButtonElement>(null)
  const bar = useRef<HTMLDivElement>(null)
  const hover = useRef<ReturnType<typeof setTimeout>>(undefined)
  const id = useId()

  const currentGroup = groups.find((g) => g.links.some((l) => isCurrentPage(pathname, l.match)))?.key ?? null
  const closeAll = () => {
    // A hover still waiting to open would undo the dismissal.
    clearTimeout(hover.current)
    setMenuOpen(false)
    showGroup(null)
  }

  // Escape closes everything; a click outside closes a desktop dropdown; going
  // to desktop width closes the mobile panel.
  useEffect(() => {
    if (!menuOpen && !openGroup) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      const active = document.activeElement
      const item = openGroup ? nav.current?.querySelector(`[data-group="${openGroup}"]`) : null
      closeAll()
      if (menuOpen && !isDesktop()) burger.current?.focus()
      else if (item?.contains(active)) item.querySelector('button')?.focus()
    }
    const onPointerDown = (e: PointerEvent) => {
      if (isDesktop() && !nav.current?.contains(e.target as Node)) closeAll()
    }
    const desktop = window.matchMedia(DESKTOP)
    const onWidth = () => desktop.matches && setMenuOpen(false)
    document.addEventListener('keydown', onKeyDown)
    document.addEventListener('pointerdown', onPointerDown)
    desktop.addEventListener('change', onWidth)
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      document.removeEventListener('pointerdown', onPointerDown)
      desktop.removeEventListener('change', onWidth)
    }
  }, [menuOpen, openGroup])

  useEffect(() => () => clearTimeout(hover.current), [])

  useEffect(() => {
    if (!menuOpen) return
    const header = nav.current?.closest('header')
    const behind = Array.from(header?.parentElement?.children ?? []).filter(
      (el): el is HTMLElement => el !== header && el instanceof HTMLElement && !el.inert
    )
    behind.forEach((el) => (el.inert = true))
    const root = document.documentElement
    const overflow = root.style.overflow
    root.style.overflow = 'hidden'
    nav.current?.querySelector<HTMLElement>('[aria-expanded="true"], button, a')?.focus()
    // Tab cycles through the bar and the panel; nothing else is reachable.
    const onTab = (e: KeyboardEvent) => {
      if (e.key !== 'Tab' || !bar.current) return
      const stops = Array.from(bar.current.querySelectorAll<HTMLElement>('a[href], button')).filter(
        (el) => el.getClientRects().length > 0
      )
      const edge = e.shiftKey ? stops[0] : stops[stops.length - 1]
      if (document.activeElement !== edge && bar.current.contains(document.activeElement)) return
      e.preventDefault()
      ;(e.shiftKey ? stops[stops.length - 1] : stops[0])?.focus()
    }
    document.addEventListener('keydown', onTab)
    return () => {
      document.removeEventListener('keydown', onTab)
      behind.forEach((el) => (el.inert = false))
      root.style.overflow = overflow
    }
  }, [menuOpen])

  const onHover = (key: string | null) => {
    if (!isDesktop()) return
    clearTimeout(hover.current)
    hover.current = setTimeout(() => showGroup(key), key ? HOVER_OPEN_MS : HOVER_CLOSE_MS)
  }

  const toggleMenu = () => {
    if (menuOpen) return setMenuOpen(false)
    setMenuOpen(true)
    // The panel opens on the section holding the current page (reference r16a).
    showGroup(currentGroup)
  }

  return (
    <div ref={bar} className="bar h-[60px] bg-rb-bg [@media_not_all_and_(max-width:75em)]:h-16">
      {/*
        Solid, not translucent. At 86 to 90% the page showed through the logo
        and menus while scrolling, and a blur behind it is a full-width
        backdrop filter re-run on every scrolled frame: cost on the phones
        that can least afford it, for a bar that reads the same either way.
      */}
      {/*
        The rule is on this row, not the bar, so it stops at the gutters. Its
        colours are the reference's computed values; neither is a token.

        On desktop the row is three columns with equal outer tracks, so the
        menus sit at the centre as in the reference. Unlike the reference's
        absolute centring, a track never shrinks below its content: with
        enlarged text the menus move aside instead of running under the
        utilities.
      */}
      <div className="relative mx-auto flex h-full w-[calc(100%-40px)] max-w-rb-header items-center justify-between gap-[14px] border-b border-[#c5c5c5] dark:border-[#414142] max-[360px]:gap-[6px] min-[1024px]:w-[calc(100%-66px)] [@media_not_all_and_(max-width:75em)]:grid [@media_not_all_and_(max-width:75em)]:grid-cols-[1fr_auto_1fr]">
        <div className="flex [@media_not_all_and_(max-width:75em)]:justify-self-start">{logo}</div>

        <nav
          ref={nav}
          aria-label={labels.main}
          id={`${id}-nav`}
          className={cn(
            'hidden [@media_not_all_and_(max-width:75em)]:flex [@media_not_all_and_(max-width:75em)]:h-full',
            menuOpen &&
              '[@media(max-width:75em)]:fixed [@media(max-width:75em)]:inset-x-0 [@media(max-width:75em)]:bottom-0 [@media(max-width:75em)]:top-[60px] [@media(max-width:75em)]:block [@media(max-width:75em)]:overflow-y-auto [@media(max-width:75em)]:overscroll-contain [@media(max-width:75em)]:border-t [@media(max-width:75em)]:border-rb-line [@media(max-width:75em)]:bg-rb-surface [@media(max-width:75em)]:pb-[120px]'
          )}
        >
          {groups.map((g) => {
            const open = openGroup === g.key
            return (
              <div
                key={g.key}
                data-group={g.key}
                className="relative [@media(max-width:75em)]:border-b [@media(max-width:75em)]:border-rb-line"
                onMouseEnter={() => onHover(g.key)}
                onMouseLeave={() => onHover(null)}
                onBlur={(e) => {
                  if (isDesktop() && e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) showGroup(null)
                }}
              >
                <button
                  type="button"
                  lang={g.lang}
                  aria-expanded={open}
                  aria-controls={`${id}-${g.key}`}
                  onClick={() => {
                    clearTimeout(hover.current)
                    showGroup(open ? null : g.key)
                  }}
                  className={navLinkClass(open || currentGroup === g.key)}
                >
                  {g.label}
                  <Chevron open={open} />
                </button>
                <div
                  id={`${id}-${g.key}`}
                  className={cn(
                    '[@media_not_all_and_(max-width:75em)]:absolute [@media_not_all_and_(max-width:75em)]:left-[-8px] [@media_not_all_and_(max-width:75em)]:top-[57px] [@media_not_all_and_(max-width:75em)]:w-max [@media_not_all_and_(max-width:75em)]:min-w-[214px]',
                    '[@media_not_all_and_(max-width:75em)]:rounded-[6px] [@media_not_all_and_(max-width:75em)]:border [@media_not_all_and_(max-width:75em)]:border-rb-line [@media_not_all_and_(max-width:75em)]:bg-rb-surface dark:[@media_not_all_and_(max-width:75em)]:border-rb-line-2',
                    '[@media_not_all_and_(max-width:75em)]:shadow-[0_16px_40px_-18px_rgba(18,18,20,.28),0_2px_6px_rgba(18,18,20,.05)] dark:[@media_not_all_and_(max-width:75em)]:shadow-[0_18px_44px_-16px_rgba(0,0,0,.75)]',
                    '[@media_not_all_and_(max-width:75em)]:transition-[opacity,transform,visibility] [@media_not_all_and_(max-width:75em)]:[transition-duration:160ms] motion-reduce:transition-none',
                    '[@media(max-width:75em)]:bg-rb-bg',
                    // Visible the instant it opens, so a Tab straight after Enter lands
                    // inside; on close, visibility waits for the fade.
                    open
                      ? '[@media_not_all_and_(max-width:75em)]:visible [@media_not_all_and_(max-width:75em)]:translate-y-0 [@media_not_all_and_(max-width:75em)]:opacity-100 [@media_not_all_and_(max-width:75em)]:[transition-property:opacity,transform]'
                      : '[@media(max-width:75em)]:hidden [@media_not_all_and_(max-width:75em)]:invisible [@media_not_all_and_(max-width:75em)]:-translate-y-1 [@media_not_all_and_(max-width:75em)]:opacity-0'
                  )}
                >
                  <ul className="grid [@media_not_all_and_(max-width:75em)]:p-2 [@media(max-width:75em)]:px-3 [@media(max-width:75em)]:pb-4 [@media(max-width:75em)]:pt-1">
                    {g.links.map((l) => (
                      <li key={l.href}>
                        <MenuLink link={l} current={isCurrentPage(pathname, l.match)} onNavigate={closeAll} />
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            )
          })}
          <div className="[@media(max-width:75em)]:border-b [@media(max-width:75em)]:border-rb-line">
            <Link
              href={ecosystem.href}
              lang={ecosystem.lang}
              aria-current={isCurrentPage(pathname, ecosystem.match) ? 'page' : undefined}
              onClick={closeAll}
              className={navLinkClass(isCurrentPage(pathname, ecosystem.match))}
            >
              {ecosystem.label}
            </Link>
          </div>
          <div className={cn('hidden p-6', menuOpen && '[@media(max-width:75em)]:block')}>
            <a
              href={cta.href}
              lang={cta.lang}
              target="_blank"
              rel="noopener"
              onClick={closeAll}
              className="flex h-12 w-full items-center justify-center gap-[10px] border border-rb-btn bg-rb-btn px-5 text-[12px] font-medium uppercase tracking-[.12em] text-rb-on-btn transition-colors hover:border-rb-btn-hover hover:bg-rb-btn-hover"
            >
              {cta.label}
              <Arrow />
            </a>
          </div>
        </nav>

        <div className="ml-auto flex items-center gap-6 max-[639px]:gap-[2px] [@media_not_all_and_(max-width:75em)]:justify-self-end">
          {utilities}
          <a
            href={cta.href}
            lang={cta.lang}
            target="_blank"
            rel="noopener"
            onClick={closeAll}
            className="flex h-[33px] shrink-0 items-center gap-2 whitespace-nowrap border border-[#59595a] px-[10px] text-[11px] uppercase tracking-[.08em] text-rb-fg transition-colors hover:border-rb-accent hover:text-rb-accent dark:border-[#e2e2e2] dark:text-[#e2e2e2] dark:hover:border-rb-accent dark:hover:text-rb-accent max-[639px]:hidden"
          >
            {cta.label}
            <Arrow />
          </a>
          <button
            ref={burger}
            type="button"
            aria-label={labels.openMenu}
            aria-expanded={menuOpen}
            aria-controls={`${id}-nav`}
            onClick={toggleMenu}
            className="group relative -mr-[10px] hidden size-11 shrink-0 items-center justify-center [@media(max-width:75em)]:flex"
          >
            <span
              aria-hidden="true"
              className={cn(
                'relative block h-[1.5px] w-[18px] bg-rb-fg transition-[transform,background] duration-200',
                "before:absolute before:-top-[6px] before:left-0 before:h-[1.5px] before:w-[18px] before:bg-rb-fg before:transition-transform before:duration-200 before:content-['']",
                "after:absolute after:left-0 after:top-[6px] after:h-[1.5px] after:w-[18px] after:bg-rb-fg after:transition-transform after:duration-200 after:content-['']",
                menuOpen &&
                  'bg-transparent before:translate-y-[6px] before:rotate-45 after:-translate-y-[6px] after:-rotate-45'
              )}
            />
          </button>
        </div>
      </div>
    </div>
  )
}

function navLinkClass(active: boolean) {
  return cn(
    'flex h-[63px] items-center gap-1 px-[15px] text-[.6797rem] font-medium uppercase tracking-[.13em] text-rb-fg transition-colors hover:text-rb-accent',
    '[@media(max-width:75em)]:h-14 [@media(max-width:75em)]:w-full [@media(max-width:75em)]:justify-between [@media(max-width:75em)]:gap-[6px] [@media(max-width:75em)]:px-6 [@media(max-width:75em)]:text-[13px] [@media(max-width:75em)]:tracking-[.14em]',
    active && 'text-rb-accent'
  )
}

function MenuLink({ link, current, onNavigate }: { link: HeaderLink; current: boolean; onNavigate: () => void }) {
  const className = cn(
    'flex items-center gap-[6px] rounded px-3 py-[7px] text-[14px] font-medium leading-[1.35] text-rb-fg transition-[background,color] [transition-duration:120ms]',
    'hover:bg-rb-bg hover:text-rb-accent focus-visible:bg-rb-bg focus-visible:text-rb-accent dark:hover:bg-[#22222a] dark:focus-visible:bg-[#22222a]',
    // py-3: 44px rows, a full tap target, in the mobile panel.
    '[@media(max-width:75em)]:py-3 [@media(max-width:75em)]:text-[15px]',
    current &&
      '[@media(max-width:75em)]:rounded-none [@media(max-width:75em)]:bg-rb-accent-soft [@media(max-width:75em)]:font-semibold [@media(max-width:75em)]:text-rb-accent [@media(max-width:75em)]:shadow-[inset_3px_0_0_var(--rb-accent)] dark:[@media(max-width:75em)]:bg-[rgba(149,161,237,.12)] dark:[@media(max-width:75em)]:text-rb-peri-300 dark:[@media(max-width:75em)]:shadow-[inset_3px_0_0_var(--rb-peri-300)]'
  )
  if (!link.external) {
    return (
      <Link
        href={link.href}
        lang={link.lang}
        aria-current={current ? 'page' : undefined}
        onClick={onNavigate}
        className={className}
      >
        {link.label}
      </Link>
    )
  }
  return (
    <a href={link.href} lang={link.lang} target="_blank" rel="noopener" onClick={onNavigate} className={className}>
      {link.label}
      {!link.arrowInCopy && (
        <span className="ext" aria-hidden="true">
          ↗
        </span>
      )}
    </a>
  )
}

function Chevron({ open }: { open: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={cn('size-2.5 shrink-0 transition-transform duration-150', open && 'rotate-180')}
    >
      <path d="M6 9l6 6 6-6" />
    </svg>
  )
}

function Arrow() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className="h-[13px] w-[14px] shrink-0"
    >
      <path d="M5 12h14M13 6l6 6-6 6" />
    </svg>
  )
}
