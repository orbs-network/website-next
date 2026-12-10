import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { expect, userEvent, within } from 'storybook/test'
import en from '@/i18n/messages/rebuild/en.json'
import { EcoFilter, type FilterCard } from './eco-filter'
import { CARDS, CHIPS, FILTERS, filterCount } from './ecosystem-model'
import './ecosystem.css'

/**
 * The Ecosystem page's one client island, the category filter over the grid,
 * with the page's own CSS and the real 39 cards: one pressed button at a time,
 * and the cards outside its category leave the grid.
 */
const meta = {
  title: 'Rebuild/Ecosystem/Filter',
  component: EcoFilter,
  decorators: [
    (Story) => (
      <div className="rb rb-eco">
        <section className="section" style={{ paddingTop: 10 }}>
          <div className="rb-wrap">
            <Story />
          </div>
        </section>
      </div>
    ),
  ],
} satisfies Meta<typeof EcoFilter>

export default meta
type Story = StoryObj<typeof meta>

const copy = en.ecosystem

const cards: FilterCard[] = CARDS.map(({ id, name, href, logo, categories }) => ({
  id,
  name: { children: name },
  ...(href ? { href } : {}),
  logo,
  categories,
  chips: categories.map((category) => {
    const chip = CHIPS[category]
    return 'name' in chip
      ? { className: chip.className, label: { children: chip.name } }
      : { label: { children: copy.card[chip.key as keyof typeof copy.card] } }
  }),
}))

const filters = FILTERS.map(({ id, name }) => ({
  id,
  count: filterCount(id),
  label: { children: name ?? copy.filter[id as keyof typeof copy.filter] },
}))

/** The names of the cards a reader can see. */
const shown = (root: HTMLElement) =>
  [...root.querySelectorAll<HTMLElement>('.ip-eco > :not([hidden]) .nm')].map((el) => el.textContent)

export const Filter: Story = {
  args: { label: { 'aria-label': copy.filter.label }, filters, cards },
  play: async ({ canvasElement, step }) => {
    const canvas = within(canvasElement)
    const group = canvas.getByRole('group', { name: 'Filter by category' })
    const button = (name: RegExp) => within(group).getByRole('button', { name })

    await step('everything shows, with All pressed', async () => {
      expect(button(/^All/)).toHaveAttribute('aria-pressed', 'true')
      expect(shown(canvasElement)).toHaveLength(39)
    })

    await step('dPERPS leaves only the perps venues, pressed alone', async () => {
      await userEvent.click(button(/^dPERPS/))
      expect(button(/^dPERPS/)).toHaveAttribute('aria-pressed', 'true')
      expect(button(/^All/)).toHaveAttribute('aria-pressed', 'false')
      expect(shown(canvasElement)).toEqual([
        'Carbon',
        'THENA',
        'QuickSwap',
        'TrebleSwap',
        'SpookySwap',
        'Gryps',
        'Atlantis',
      ])
      // Hidden cards take no room and are out of the accessibility tree.
      const hidden = canvasElement.querySelector<HTMLElement>('.ip-eco > [hidden]')!
      expect(getComputedStyle(hidden).display).toBe('none')
      expect(canvas.queryByRole('link', { name: /Odos/ })).toBeNull()
    })

    await step('stop loss and take profit shows the four venues that run it', async () => {
      await userEvent.click(button(/^Stop loss and take profit/))
      expect(shown(canvasElement)).toEqual(['THENA', 'SpookySwap', 'SushiSwap', 'Kodiak'])
    })

    await step('DragonSwap shows under dSPOT as a card that links nowhere (DEC-5)', async () => {
      await userEvent.click(button(/^dSPOT/))
      expect(shown(canvasElement)).toHaveLength(15)
      const dragon = [...canvasElement.querySelectorAll('.ip-eco > *')].find((el) =>
        el.textContent?.includes('DragonSwap')
      )!
      expect(dragon.tagName).toBe('DIV')
      expect(dragon.closest('a')).toBeNull()
      // A card box like the others, without the arrow that says it goes somewhere.
      const box = getComputedStyle(dragon)
      expect(box.display).toBe('flex')
      expect(box.minHeight).toBe('168px')
      expect(getComputedStyle(dragon.querySelector('.nm')!, '::after').content).toBe('none')
    })

    await step('All brings every card back', async () => {
      await userEvent.click(button(/^All/))
      expect(shown(canvasElement)).toHaveLength(39)
    })
  },
}

/** Each logo fills its tile at the reference's size, and none overflows the card. */
export const Tiles: Story = {
  args: { label: { 'aria-label': copy.filter.label }, filters, cards },
  play: async ({ canvasElement }) => {
    const tiles = [...canvasElement.querySelectorAll<HTMLElement>('.ip-eco .lg')]
    expect(tiles).toHaveLength(39)
    for (const tile of tiles) {
      const r = tile.getBoundingClientRect()
      // 52px square, or 40px on a phone (r8.css).
      expect([40, 52]).toContain(Math.round(r.width))
      expect(Math.round(r.height)).toBe(Math.round(r.width))
      const img = tile.querySelector('img')!.getBoundingClientRect()
      expect(img.width).toBeGreaterThan(0)
    }
    const carbon = canvasElement.querySelector<HTMLImageElement>('img[src$="/carbon-mark-on-light.svg"]')!
    const inner = carbon.parentElement!.clientWidth
    expect(parseFloat(getComputedStyle(carbon).width)).toBeCloseTo(inner * 0.742, 1)
  },
}
