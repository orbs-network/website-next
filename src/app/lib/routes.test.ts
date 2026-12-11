import { describe, expect, it } from 'vitest'
import snapshot from './contentful-snapshot/blog-posts.json'
import { encodedPostPath, slugFromParam } from './routes'

const slugs: string[] = snapshot.items.map((item) => item.fields.slug)
/** The posts that 404'd (#416): `&` in two slugs, U+200A hair spaces in the other two. */
const awkward = slugs.filter((slug) => /[^A-Za-z0-9._~-]/.test(slug))

describe('slugFromParam', () => {
  it('turns the percent-encoded param Next passes back into the Contentful slug', () => {
    expect(awkward).toHaveLength(4)
    expect(slugFromParam('Orbs-Farming-%26-Single-Stake-Goes-Live-on-Pangolin')).toBe(
      'Orbs-Farming-&-Single-Stake-Goes-Live-on-Pangolin'
    )
    expect(slugFromParam('consensus%E2%80%8A-%E2%80%8Aa-talk')).toBe('consensus - a-talk')
  })

  it('reverses encodedPostPath, the form the sitemap and canonical links use', () => {
    for (const slug of slugs) expect(slugFromParam(encodedPostPath(slug).slice(1, -1))).toBe(slug)
  })

  it('leaves an already-decoded slug as it is, as a prerendered param arrives', () => {
    for (const slug of slugs) expect(slugFromParam(slug)).toBe(slug)
  })

  it('returns a param that is not valid percent-encoding unchanged', () => {
    expect(slugFromParam('100%-on-chain')).toBe('100%-on-chain')
  })
})
