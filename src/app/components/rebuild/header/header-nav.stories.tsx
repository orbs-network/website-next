import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { expect, userEvent, waitFor, within } from 'storybook/test'
import { HeaderNav, type HeaderGroup } from './header-nav'

const GROUPS: HeaderGroup[] = [
  {
    key: 'products',
    label: 'Products',
    links: [
      { href: '/dperps/', label: 'dPERPS', external: false, match: '/dperps' },
      { href: '/dspot/', label: 'dSPOT', external: false, match: '/dspot' },
    ],
  },
  { key: 'builders', label: 'Builders', links: [{ href: '/build/', label: 'Build', external: false }] },
  {
    key: 'network',
    label: 'Network',
    links: [
      { href: '/pos/', label: 'Proof of Stake', external: false, match: '/pos' },
      {
        href: 'https://status.orbs.network/',
        label: (
          <>
            Network status{' '}
            <span className="ext" aria-hidden="true">
              ↗
            </span>
          </>
        ),
        external: true,
        arrowInCopy: true,
      },
      { href: 'https://github.com/orbs-network', label: 'GitHub', external: true },
    ],
  },
  { key: 'resources', label: 'Resources', links: [{ href: '/blog/', label: 'Newsroom', external: false }] },
]

const meta = {
  title: 'Rebuild/HeaderNav',
  component: HeaderNav,
  args: {
    groups: GROUPS,
    ecosystem: { href: '/ecosystem/', label: 'Ecosystem', external: false, match: '/ecosystem' },
    cta: { href: 'https://launch.orbs.network/', label: 'Set up perps' },
    labels: { main: 'Main', openMenu: 'Open menu' },
    logo: <a href="#home">Orbs</a>,
    utilities: <button style={{ width: 130 }}>EN · theme</button>,
  },
  decorators: [
    (Story) => (
      <>
        <header className="rb rb-header">
          <Story />
        </header>
        <main style={{ height: '200vh' }}>
          <a href="#behind">Behind the panel</a>
        </main>
      </>
    ),
  ],
  parameters: {
    nextjs: { appDirectory: true, navigation: { pathname: '/dperps/' } },
    // The bar is a burger at 1200px and below, so the menus are only in the
    // accessibility tree on a desktop-width canvas.
    viewport: {
      options: {
        desktop1440: { name: 'Desktop 1440', styles: { width: '1440px', height: '900px' } },
        phone390: { name: 'Phone 390', styles: { width: '390px', height: '844px' } },
        desktop1201: { name: 'Desktop 1201', styles: { width: '1201px', height: '900px' } },
      },
    },
  },
  globals: { viewport: { value: 'desktop1440' } },
} satisfies Meta<typeof HeaderNav>

export default meta
type Story = StoryObj<typeof meta>

const groupButton = (el: HTMLElement, name: string) => within(el).getByRole('button', { name: new RegExp(`^${name}`) })

/** SPEC RB-03: the current page carries `aria-current="page"`; its section is marked too. */
export const MarksTheCurrentPage: Story = {
  play: async ({ canvasElement }) => {
    const current = canvasElement.querySelectorAll('a[aria-current="page"]')
    await expect([...current].map((a) => a.textContent)).toEqual(['dPERPS'])
    await expect(groupButton(canvasElement, 'Products').classList.contains('text-rb-accent')).toBe(true)
    await expect(groupButton(canvasElement, 'Network').classList.contains('text-rb-accent')).toBe(false)
  },
}

/** SPEC RB-03: Enter or Space opens a menu; Escape closes it and returns focus. */
export const KeyboardOpensAndEscapeReturnsFocus: Story = {
  play: async ({ canvasElement }) => {
    const network = groupButton(canvasElement, 'Network')
    await expect(network).toHaveAttribute('aria-expanded', 'false')
    network.focus()
    await userEvent.keyboard('{Enter}')
    await expect(network).toHaveAttribute('aria-expanded', 'true')
    await userEvent.tab()
    await expect(document.activeElement).toHaveTextContent('Proof of Stake')
    await userEvent.keyboard('{Escape}')
    await expect(network).toHaveAttribute('aria-expanded', 'false')
    await expect(document.activeElement).toBe(network)
    await userEvent.keyboard(' ')
    await expect(network).toHaveAttribute('aria-expanded', 'true')
    await userEvent.keyboard('{Escape}')
  },
}

/** Opening one menu closes the other. */
export const OneMenuAtATime: Story = {
  play: async ({ canvasElement }) => {
    await userEvent.click(groupButton(canvasElement, 'Products'))
    await userEvent.click(groupButton(canvasElement, 'Network'))
    await expect(groupButton(canvasElement, 'Products')).toHaveAttribute('aria-expanded', 'false')
    await expect(groupButton(canvasElement, 'Network')).toHaveAttribute('aria-expanded', 'true')
  },
}

/** SPEC RB-03: external links open in a new tab with `rel=noopener` and show the arrow, once. */
export const ExternalLinksOpenInANewTabWithOneArrow: Story = {
  play: async ({ canvasElement }) => {
    const external = [...canvasElement.querySelectorAll<HTMLAnchorElement>('a[href^="https://"]')]
    await expect(external.length).toBe(4)
    for (const a of external) {
      await expect(a).toHaveAttribute('target', '_blank')
      await expect(a).toHaveAttribute('rel', 'noopener')
    }
    const arrows = (href: string) => canvasElement.querySelectorAll(`a[href="${href}"] .ext`).length
    await expect(arrows('https://status.orbs.network/')).toBe(1)
    await expect(arrows('https://github.com/orbs-network')).toBe(1)
    const internal = canvasElement.querySelector('a[href="/pos/"]')!
    await expect(internal).not.toHaveAttribute('target')
  },
}

/** At 1200px and below: the burger opens the panel on the current section; Escape closes it. */
export const BurgerOpensOnTheCurrentSection: Story = {
  globals: { viewport: { value: 'phone390' } },
  play: async ({ canvasElement }) => {
    await expect(window.innerWidth).toBeLessThanOrEqual(1200)
    const burger = within(canvasElement).getByRole('button', { name: 'Open menu' })
    await userEvent.click(burger)
    await expect(burger).toHaveAttribute('aria-expanded', 'true')
    await expect(groupButton(canvasElement, 'Products')).toHaveAttribute('aria-expanded', 'true')
    await userEvent.keyboard('{Escape}')
    await waitFor(() => expect(burger).toHaveAttribute('aria-expanded', 'false'))
    await expect(document.activeElement).toBe(burger)
  },
}

/** The open panel owns focus and scrolling; the page behind it is inert until it closes. */
export const OpenPanelHoldsFocusAndScroll: Story = {
  globals: { viewport: { value: 'phone390' } },
  play: async ({ canvasElement }) => {
    const burger = within(canvasElement).getByRole('button', { name: 'Open menu' })
    const main = canvasElement.querySelector('main')!
    await userEvent.click(burger)
    await expect(document.activeElement).toBe(groupButton(canvasElement, 'Products'))
    await expect(main.inert).toBe(true)
    await expect(getComputedStyle(document.documentElement).overflow).toBe('hidden')
    // Tab and Shift+Tab cycle through the bar and panel, never reaching the page.
    const logo = within(canvasElement).getByRole('link', { name: 'Orbs' })
    burger.focus()
    await userEvent.tab()
    await expect(document.activeElement).toBe(logo)
    await userEvent.tab()
    await expect(document.activeElement).toBe(groupButton(canvasElement, 'Products'))
    await userEvent.tab({ shift: true })
    await expect(document.activeElement).toBe(logo)
    await userEvent.tab({ shift: true })
    await expect(document.activeElement).toBe(burger)
    await userEvent.click(burger)
    await expect(main.inert).toBe(false)
    await expect(document.documentElement.style.overflow).toBe('')
  },
}

/** Following a link closes the panel, even to the page already showing. */
export const FollowingALinkClosesThePanel: Story = {
  globals: { viewport: { value: 'phone390' } },
  play: async ({ canvasElement }) => {
    const burger = within(canvasElement).getByRole('button', { name: 'Open menu' })
    await userEvent.click(burger)
    await userEvent.click(within(canvasElement).getByRole('link', { name: 'dPERPS' }))
    await expect(burger).toHaveAttribute('aria-expanded', 'false')
    // External links open a new tab; the panel is closed on return.
    await userEvent.click(burger)
    await userEvent.click(within(canvasElement).getByRole('button', { name: /^Network/ }))
    const github = within(canvasElement).getByRole('link', { name: 'GitHub' })
    github.addEventListener('click', (e) => e.preventDefault())
    await userEvent.click(github)
    await expect(burger).toHaveAttribute('aria-expanded', 'false')
    await expect(canvasElement.querySelector('main')!.inert).toBe(false)
  },
}

/** WCAG 1.4.4: with text at 150% the menus move aside rather than run under the utilities. */
export const EnlargedTextDoesNotOverlap: Story = {
  globals: { viewport: { value: 'desktop1201' } },
  play: async ({ canvasElement }) => {
    const root = document.documentElement
    root.style.fontSize = '24px'
    try {
      const nav = canvasElement.querySelector('nav')!.getBoundingClientRect()
      const utilities = within(canvasElement).getByRole('button', { name: /theme/ }).getBoundingClientRect()
      await expect(nav.right).toBeLessThanOrEqual(utilities.left)
    } finally {
      root.style.fontSize = ''
    }
  },
}

/** At normal size the menus are centred in the row, as in the reference. */
export const MenusAreCentred: Story = {
  play: async ({ canvasElement }) => {
    const row = canvasElement.querySelector('nav')!.parentElement!.getBoundingClientRect()
    const nav = canvasElement.querySelector('nav')!.getBoundingClientRect()
    await expect(Math.abs(nav.left + nav.width / 2 - (row.left + row.width / 2))).toBeLessThan(1)
  },
}

/** Hover, click and Escape inside the 90ms hover delay: the pending hover must not reopen it. */
export const EscapeCancelsAPendingHover: Story = {
  play: async ({ canvasElement }) => {
    const products = groupButton(canvasElement, 'Products')
    await userEvent.hover(products)
    await userEvent.click(products)
    await userEvent.keyboard('{Escape}')
    await new Promise((r) => setTimeout(r, 200))
    await expect(products).toHaveAttribute('aria-expanded', 'false')
  },
}
