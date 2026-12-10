import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { expect, within } from 'storybook/test'
import type { MediaMentionFields } from '@/app/lib/api'
import snapshot from '@/app/lib/contentful-snapshot/media-mentions.json'
import { MentionRow, NewsPager } from './media-list'
import './media.css'

/**
 * The Media page's list, in the page's own CSS: twelve mentions from the
 * committed Contentful snapshot as rows, then the pager pages 2 and later
 * carry. The page itself is an async server component; these are its parts.
 */
const MENTIONS = (snapshot.items as { fields: MediaMentionFields }[]).slice(12, 24).map(({ fields }) => fields)

function MediaList({ locale, current, total }: { locale: 'en' | 'ko'; current: number; total: number }) {
  return (
    <div className="rb rb-news">
      <section className="section" style={{ paddingTop: 10 }}>
        <div className="rb-wrap">
          <div className="ip-rowlist">
            {MENTIONS.map((mention) => (
              <MentionRow key={mention.url} mention={mention} locale={locale} />
            ))}
          </div>
          <div className="cta-row" style={{ justifyContent: 'space-between' }}>
            <NewsPager
              current={current}
              total={total}
              label={locale === 'en' ? 'Media' : '미디어'}
              href={(page) => (page === 1 ? '/news/' : `/news/page/${page}/`)}
            />
          </div>
        </div>
      </section>
    </div>
  )
}

const meta = {
  title: 'Rebuild/Media/List',
  component: MediaList,
} satisfies Meta<typeof MediaList>

export default meta
type Story = StoryObj<typeof meta>

export const PageTwo: Story = {
  args: { locale: 'en', current: 2, total: 29 },
  play: async ({ canvasElement, step }) => {
    const canvas = within(canvasElement)

    await step('each row is one link out: publication, headline and date in one line', async () => {
      const rows = canvasElement.querySelectorAll<HTMLAnchorElement>('.ip-rowlist > a')
      expect(rows).toHaveLength(12)
      for (const row of rows) {
        expect(row).toHaveAttribute('target', '_blank')
        expect(row).toHaveAttribute('rel', 'noopener')
        const [id, tt, dt] = [...row.children] as HTMLElement[]
        expect(id.textContent).not.toBe('')
        expect(dt.querySelector('time')).not.toBeNull()
        // On a wide screen the three columns sit side by side, top-aligned.
        if (window.innerWidth >= 900) {
          expect(Math.abs(id.getBoundingClientRect().top - tt.getBoundingClientRect().top)).toBeLessThan(8)
          expect(tt.getBoundingClientRect().left).toBeGreaterThan(id.getBoundingClientRect().right - 1)
        }
      }
    })

    await step('the pager marks this page and links its neighbours', async () => {
      const pager = canvas.getByRole('navigation', { name: 'Media' })
      const links = within(pager).getAllByRole('link')
      expect(links.map((a) => a.textContent)).toEqual(['1', '2', '3', '29'])
      expect(within(pager).getByRole('link', { current: 'page' })).toHaveTextContent('2')
      expect(links[0]).toHaveAttribute('rel', 'prev')
      expect(links[0]).toHaveAttribute('href', '/news/')
      expect(links[2]).toHaveAttribute('rel', 'next')
      // A tap target, not a bare digit.
      for (const a of links) expect(a.getBoundingClientRect().width).toBeGreaterThanOrEqual(36)
    })
  },
}

export const MiddlePageNarrow: Story = {
  args: { locale: 'ko', current: 14, total: 29 },
  decorators: [
    (Story) => (
      <div style={{ width: 320 }}>
        <Story />
      </div>
    ),
  ],
  play: async ({ canvasElement }) => {
    const pager = within(canvasElement).getByRole('navigation', { name: '미디어' })
    expect([...pager.children].map((el) => el.textContent)).toEqual(['1', '…', '13', '14', '15', '…', '29'])
    // The widest pager fits a 320px phone: it wraps rather than scrolls (#389).
    expect(pager.scrollWidth).toBeLessThanOrEqual(pager.clientWidth)
    expect(pager.getBoundingClientRect().right).toBeLessThanOrEqual(320 + canvasElement.getBoundingClientRect().left)
    // Publication names and headlines say they are English in a Korean page (#103).
    expect(canvasElement.querySelector('.ip-rowlist .tt')).toHaveAttribute('lang', 'en')
  },
}
