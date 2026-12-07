import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { expect, userEvent, within } from 'storybook/test'
import en from '@/i18n/messages/rebuild/en.json'
import { DperpsFaq } from './dperps-faq'
import './dperps.css'

const IDS = ['launch', 'kol', 'leverage', 'spot'] as const

const meta = {
  title: 'Rebuild/dPERPS/Faq',
  component: DperpsFaq,
  args: {
    items: IDS.map((id) => ({ id, q: { children: en.dperps.faq[id].q }, a: { children: en.dperps.faq[id].a } })),
  },
  decorators: [
    (Story) => (
      <div className="rb rb-dperps">
        <section className="section">
          <div className="rb-wrap faq-grid">
            <div />
            <Story />
          </div>
        </section>
      </div>
    ),
  ],
} satisfies Meta<typeof DperpsFaq>

export default meta
type Story = StoryObj<typeof meta>

const disclosures = (root: HTMLElement) => [...root.querySelectorAll('details')]

/** The first answer is open on arrival; the rest are closed and hide their answers. */
export const FirstOpen: Story = {
  play: async ({ canvasElement }) => {
    const all = disclosures(canvasElement)
    await expect(all.map((d) => d.open)).toEqual([true, false, false, false])
    await expect(within(canvasElement).getByText(en.dperps.faq.launch.a)).toBeVisible()
    await expect(within(canvasElement).getByText(en.dperps.faq.kol.a)).not.toBeVisible()
  },
}

/** Each question toggles on click, independently of the others, and is reachable by Tab. */
export const Toggles: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const all = disclosures(canvasElement)

    await userEvent.click(canvas.getByText(en.dperps.faq.kol.q))
    await expect(all[1].open).toBe(true)
    await expect(canvas.getByText(en.dperps.faq.kol.a)).toBeVisible()
    await expect(all[0].open).toBe(true)

    // Summaries are in the tab order (the click focused the second). Enter and Space are the
    // browser's own <summary> activation, which simulated key events do not reproduce.
    await expect(all[1].querySelector('summary')).toHaveFocus()
    await userEvent.tab()
    await expect(all[2].querySelector('summary')).toHaveFocus()

    await userEvent.click(canvas.getByText(en.dperps.faq.launch.q))
    await expect(all[0].open).toBe(false)
  },
}
