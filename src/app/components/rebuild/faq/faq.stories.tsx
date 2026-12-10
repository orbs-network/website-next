import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { expect, userEvent, waitFor, within } from 'storybook/test'
import en from '@/i18n/messages/rebuild/en.json'
import { RebuildFaq } from '../faq'
import { FAQ_SECTIONS } from './faq-model'
import { FaqNav } from './faq-nav'
import './faq.css'

/** Answers as plain text: the stories exercise the nav and the disclosures, not the links. */
const plain = (value: string) => value.replace(/<\/?[a-z0-9]+>/g, '').replace(/''/g, "'")

/**
 * The FAQ page's list with its section nav (`FaqNav`), in the page's own CSS:
 * the nav marks the section the reader is in, on a click and as they scroll.
 */
function FaqList() {
  return (
    // A jump link would navigate the test runner's frame; the nav's own click handler still runs.
    <div className="rb rb-faq" onClickCapture={(e) => e.preventDefault()}>
      <section className="section" style={{ paddingTop: 10 }}>
        <div className="rb-wrap faq-grid">
          <div>
            <FaqNav label={en.faq.sections.label}>
              {FAQ_SECTIONS.map(({ id }, i) => (
                <a key={id} href={`#${id}`} aria-current={i === 0 ? 'true' : 'false'}>
                  {en.faq.sections[id].name}
                </a>
              ))}
            </FaqNav>
          </div>
          <div>
            {FAQ_SECTIONS.map(({ id, items }, i) => (
              <div key={id} className="ip-faq-group ip-anchor" id={id}>
                <span className="eyebrow">{en.faq.sections[id].eyebrow}</span>
                <RebuildFaq
                  openFirst={i === 0}
                  items={items.map((item) => ({
                    id: item,
                    q: { children: en.faq.items[item].q },
                    a: { children: plain(en.faq.items[item].a) },
                  }))}
                />
              </div>
            ))}
            {/* Room to scroll the last section past the line. */}
            <div style={{ height: '100vh' }} />
          </div>
        </div>
      </section>
    </div>
  )
}

const meta = {
  title: 'Rebuild/FAQ/Sections',
  render: () => <FaqList />,
  parameters: { layout: 'fullscreen' },
} satisfies Meta

export default meta
type Story = StoryObj<typeof meta>

const current = (root: HTMLElement) =>
  [...root.querySelectorAll('.ip-faq-nav a')]
    .filter((a) => a.getAttribute('aria-current') === 'true')
    .map((a) => a.textContent)

/** Only the very first question is open; the nav starts on the first section. */
export const FirstOpen: Story = {
  play: async ({ canvasElement }) => {
    const open = [...canvasElement.querySelectorAll('details')].map((d) => d.open)
    await expect(open.filter(Boolean)).toHaveLength(1)
    await expect(open[0]).toBe(true)
    await expect(current(canvasElement)).toEqual([en.faq.sections.orbs.name])
  },
}

/** A click marks its section at once; scrolling then follows the reader. */
export const FollowsTheReader: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await userEvent.click(canvas.getByRole('link', { name: en.faq.sections.staking.name }))
    await expect(current(canvasElement)).toEqual([en.faq.sections.staking.name])

    const start = canvasElement.querySelector<HTMLElement>('#start')!
    window.scrollTo(0, start.getBoundingClientRect().top + window.scrollY - 100)
    await waitFor(() => expect(current(canvasElement)).toEqual([en.faq.sections.start.name]))
    window.scrollTo(0, 0)
    await waitFor(() => expect(current(canvasElement)).toEqual([en.faq.sections.orbs.name]))
  },
}

/** Below 900px the nav is a row of pills, the current one filled. */
export const PillsOnNarrowScreens: Story = {
  parameters: {
    viewport: { options: { phone390: { name: 'Phone 390', styles: { width: '390px', height: '844px' } } } },
  },
  globals: { viewport: { value: 'phone390' } },
  play: async ({ canvasElement }) => {
    const nav = canvasElement.querySelector<HTMLElement>('.ip-faq-nav')!
    await expect(getComputedStyle(nav).flexDirection).toBe('row')
    const [first, second] = [...nav.querySelectorAll('a')]
    await expect(getComputedStyle(first).backgroundColor).not.toBe(getComputedStyle(second).backgroundColor)
  },
}
