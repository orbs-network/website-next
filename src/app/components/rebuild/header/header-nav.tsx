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

/** The reference switches to the burger at 1200px and below. */
const DESKTOP = '(min-width: 1201px)'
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
      if (isDesktop() && !nav.current?.contains(e.target as Node)) showGroup(null)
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
    <div
      ref={bar}
      className="bar h-[60px] bg-[color-mix(in_srgb,var(--rb-bg)_90%,transparent)] dark:bg-[color-mix(in_srgb,var(--rb-bg)_86%,transparent)] min-[1201px]:h-16"
    >
      {/*
        The rule is on this row, not the bar, so it stops at the gutters. Its
        colours are the reference's computed values; neither is a token.
      */}
      <div className="relative mx-auto flex h-full w-[calc(100%-40px)] max-w-rb-header items-center justify-between gap-[14px] border-b border-[#c5c5c5] dark:border-[#414142] max-[360px]:gap-[6px] min-[1024px]:w-[calc(100%-66px)]">
        {logo}

        <nav
          ref={nav}
          aria-label={labels.main}
          id={`${id}-nav`}
          className={cn(
            'hidden min-[1201px]:absolute min-[1201px]:inset-y-0 min-[1201px]:left-1/2 min-[1201px]:flex min-[1201px]:-translate-x-1/2',
            menuOpen &&
              'max-[1200px]:fixed max-[1200px]:inset-x-0 max-[1200px]:bottom-0 max-[1200px]:top-[60px] max-[1200px]:block max-[1200px]:overflow-y-auto max-[1200px]:overscroll-contain max-[1200px]:border-t max-[1200px]:border-rb-line max-[1200px]:bg-rb-surface max-[1200px]:pb-[120px]'
          )}
        >
          {groups.map((g) => {
            const open = openGroup === g.key
            return (
              <div
                key={g.key}
                data-group={g.key}
                className="relative max-[1200px]:border-b max-[1200px]:border-rb-line"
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
                  onClick={() => showGroup(open ? null : g.key)}
                  className={navLinkClass(open || currentGroup === g.key)}
                >
                  {g.label}
                  <Chevron open={open} />
                </button>
                <div
                  id={`${id}-${g.key}`}
                  className={cn(
                    'min-[1201px]:absolute min-[1201px]:left-[-8px] min-[1201px]:top-[57px] min-[1201px]:w-max min-[1201px]:min-w-[214px]',
                    'min-[1201px]:rounded-[6px] min-[1201px]:border min-[1201px]:border-rb-line min-[1201px]:bg-rb-surface dark:min-[1201px]:border-rb-line-2',
                    'min-[1201px]:shadow-[0_16px_40px_-18px_rgba(18,18,20,.28),0_2px_6px_rgba(18,18,20,.05)] dark:min-[1201px]:shadow-[0_18px_44px_-16px_rgba(0,0,0,.75)]',
                    'min-[1201px]:transition-[opacity,transform,visibility] min-[1201px]:duration-[160ms] motion-reduce:transition-none',
                    'max-[1200px]:bg-rb-bg',
                    // Visible the instant it opens, so a Tab straight after Enter lands
                    // inside; on close, visibility waits for the fade.
                    open
                      ? 'min-[1201px]:visible min-[1201px]:translate-y-0 min-[1201px]:opacity-100 min-[1201px]:[transition-property:opacity,transform]'
                      : 'max-[1200px]:hidden min-[1201px]:invisible min-[1201px]:-translate-y-1 min-[1201px]:opacity-0'
                  )}
                >
                  <ul className="grid min-[1201px]:p-2 max-[1200px]:px-3 max-[1200px]:pb-4 max-[1200px]:pt-1">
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
          <div className="max-[1200px]:border-b max-[1200px]:border-rb-line">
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
          <div className={cn('hidden p-6', menuOpen && 'max-[1200px]:block')}>
            <a
              href={cta.href}
              lang={cta.lang}
              target="_blank"
              rel="noopener"
              onClick={closeAll}
              className="flex h-12 w-full items-center justify-center gap-[10px] border border-rb-fg bg-rb-fg px-5 text-[12px] font-medium uppercase tracking-[.12em] text-white transition-colors dark:text-rb-bg"
            >
              {cta.label}
              <Arrow />
            </a>
          </div>
        </nav>

        <div className="ml-auto flex items-center gap-6 max-[639px]:gap-[2px]">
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
            className="group relative -mr-[10px] hidden size-11 shrink-0 items-center justify-center max-[1200px]:flex"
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
    'max-[1200px]:h-14 max-[1200px]:w-full max-[1200px]:justify-between max-[1200px]:gap-[6px] max-[1200px]:px-6 max-[1200px]:text-[13px] max-[1200px]:tracking-[.14em]',
    active && 'text-rb-accent'
  )
}

function MenuLink({ link, current, onNavigate }: { link: HeaderLink; current: boolean; onNavigate: () => void }) {
  const className = cn(
    'flex items-center gap-[6px] rounded px-3 py-[7px] text-[14px] font-medium leading-[1.35] text-rb-fg transition-[background,color] duration-[120ms]',
    'hover:bg-rb-bg hover:text-rb-accent focus-visible:bg-rb-bg focus-visible:text-rb-accent dark:hover:bg-[#22222a] dark:focus-visible:bg-[#22222a]',
    'max-[1200px]:py-[10px] max-[1200px]:text-[15px]',
    current &&
      'max-[1200px]:rounded-none max-[1200px]:bg-rb-accent-soft max-[1200px]:font-semibold max-[1200px]:text-rb-accent max-[1200px]:shadow-[inset_3px_0_0_var(--rb-accent)] dark:max-[1200px]:bg-[rgba(149,161,237,.12)] dark:max-[1200px]:text-rb-peri-300 dark:max-[1200px]:shadow-[inset_3px_0_0_var(--rb-peri-300)]'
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
