'use client'

import { usePathname } from 'next/navigation'
import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react'
import { localeHref, shouldShowSelector } from '@/i18n/availability'
import { splitLocale, type Locale } from '@/i18n/locales'
import { cn } from '@/lib/utils'

/** Reference order and labels: codes on the button, own-language names in the menu. */
const CHOICES: { locale: Locale; code: string; name: string }[] = [
  { locale: 'en', code: 'EN', name: 'English' },
  { locale: 'ko', code: 'KO', name: '한국어' },
  { locale: 'ja', code: 'JA', name: '日本語' },
]

/**
 * The language button and its menu: the same page in another locale, or the
 * English page where that locale has none (`localeHref` owns the rule).
 *
 * Plain `<a>` rather than `next/link`: each locale has its own root layout, so
 * switching is a full document load anyway and a client transition would only
 * be prefetched to be abandoned.
 *
 * Pages that exist only in English (the blog, the press archive, legal pages
 * not yet translated) get no button: every choice would lead back to the page
 * already showing, or off the article being read.
 */
export function LanguageMenu({ label }: { label: string }) {
  const pathname = usePathname()
  const { locale: current, pathname: path } = splitLocale(pathname)
  const [openAt, setOpenAt] = useState<string | null>(null)
  const open = openAt === pathname
  const root = useRef<HTMLDivElement>(null)
  const button = useRef<HTMLButtonElement>(null)
  const menuId = useId()

  useEffect(() => {
    if (!open) return
    const onPointerDown = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpenAt(null)
    }
    document.addEventListener('pointerdown', onPointerDown)
    return () => document.removeEventListener('pointerdown', onPointerDown)
  }, [open])

  if (!shouldShowSelector(path)) return null

  const links = () => Array.from(root.current?.querySelectorAll<HTMLAnchorElement>('a') ?? [])

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Escape' && open) {
      e.preventDefault()
      // The header's own Escape handler would also act; this one is enough.
      e.stopPropagation()
      setOpenAt(null)
      button.current?.focus()
    } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      setOpenAt(pathname)
      // The menu is `hidden` until this render commits; focus after it.
      requestAnimationFrame(() => {
        const all = links()
        const at = all.indexOf(document.activeElement as HTMLAnchorElement)
        const step = e.key === 'ArrowDown' ? 1 : all.length - 1
        const next =
          at < 0
            ? Math.max(
                0,
                all.findIndex((a) => a.hasAttribute('aria-current'))
              )
            : (at + step) % all.length
        all[next]?.focus()
      })
    }
  }

  return (
    <div
      ref={root}
      className="rb-lang relative h-full"
      onKeyDown={onKeyDown}
      onBlur={(e) => {
        if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) setOpenAt(null)
      }}
    >
      <button
        ref={button}
        type="button"
        aria-expanded={open}
        aria-controls={menuId}
        onClick={() => setOpenAt(open ? null : pathname)}
        className={cn(
          'flex h-full min-w-[44px] items-center justify-center gap-[5px] px-2 text-[.6797rem] font-medium uppercase tracking-[.13em] text-rb-fg transition-colors hover:text-rb-accent',
          '[@media(max-width:75em)]:px-[6px] [@media(max-width:75em)]:text-[12px] max-[360px]:gap-1 max-[360px]:px-1',
          open && 'text-rb-accent'
        )}
      >
        <span className="sr-only">{label}</span>
        <span translate="no">{CHOICES.find((c) => c.locale === current)?.code}</span>
        <svg
          viewBox="0 0 12 12"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.1"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
          className={cn('size-2.5 transition-transform duration-150', open && 'rotate-180')}
        >
          <path d="M2.5 4.5 6 8l3.5-3.5" />
        </svg>
      </button>
      <ul
        id={menuId}
        hidden={!open}
        translate="no"
        className={cn(
          'absolute right-[-10px] top-[44px] z-[70] min-w-[156px] rounded-[6px] border border-rb-line bg-rb-surface p-[6px]',
          'shadow-[0_16px_40px_-18px_rgba(18,18,20,.28),0_2px_6px_rgba(18,18,20,.05)] dark:shadow-[0_16px_40px_-18px_rgba(0,0,0,.7),0_2px_6px_rgba(0,0,0,.3)]',
          '[@media(max-width:75em)]:right-[-6px] [@media(max-width:75em)]:top-[50px] [@media(max-width:75em)]:min-w-[168px]'
        )}
      >
        {CHOICES.map(({ locale, name }) => (
          <li key={locale}>
            <a
              href={localeHref(path, locale)}
              hrefLang={locale}
              lang={locale}
              aria-current={locale === current ? 'true' : undefined}
              className={cn(
                'flex items-center justify-between gap-3 rounded px-3 py-2 text-[14px] font-medium text-rb-fg transition-colors',
                'hover:bg-rb-bg hover:text-rb-accent focus-visible:bg-rb-bg focus-visible:text-rb-accent',
                '[@media(max-width:75em)]:min-h-[44px] [@media(max-width:75em)]:text-[15px]',
                locale === current &&
                  "text-rb-accent after:mb-[3px] after:h-[5px] after:w-[9px] after:-rotate-45 after:border-b after:border-l after:border-current after:content-['']"
              )}
            >
              {name}
            </a>
          </li>
        ))}
      </ul>
    </div>
  )
}
