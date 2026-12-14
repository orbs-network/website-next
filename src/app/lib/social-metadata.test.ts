import { describe, expect, it } from 'vitest'
import { marketingSocialImage, socialMetadata, withSocialMetadata } from './social-metadata'

describe('page sharing metadata', () => {
  it("supplies the home page's share image and complete OG/X cards without inventing a layout URL", () => {
    const metadata = socialMetadata({ title: 'Orbs', description: 'Site description' })
    expect(metadata.openGraph).toMatchObject({
      title: 'Orbs',
      siteName: 'Orbs',
      description: 'Site description',
      type: 'website',
      locale: 'en_US',
      images: [{ url: 'https://www.orbs.com/social/en/home.png', width: 1200, height: 630, alt: 'Orbs' }],
    })
    expect(metadata.openGraph).not.toHaveProperty('url')
    expect(metadata.twitter).toMatchObject({ card: 'summary_large_image', site: '@orbs_network', title: 'Orbs' })
  })

  it("shares the default image in the reader's locale, never the blog's placeholder cover", () => {
    for (const locale of ['en', 'ko', 'ja'] as const) {
      const { openGraph, twitter } = socialMetadata({ title: 'Contact', description: 'd', locale })
      const url = `https://www.orbs.com/social/${locale}/home.png`
      expect(openGraph).toMatchObject({ images: [{ url, alt: 'Contact' }] })
      expect(twitter).toMatchObject({ images: [{ url, alt: 'Contact' }] })
    }
  })

  it('keeps canonical/hreflang and robots intact while giving a Korean page its own metadata', () => {
    const original = {
      title: '제목',
      description: '설명',
      alternates: { canonical: 'https://www.orbs.com/ko/contact/', languages: { en: 'https://www.orbs.com/contact/' } },
      robots: { index: false, follow: true },
    }
    const metadata = withSocialMetadata(original, {
      locale: 'ko',
      image: { url: '/social/dtwap.png', width: 1200, height: 630 },
    })
    expect(metadata.alternates).toEqual(original.alternates)
    expect(metadata.robots).toEqual(original.robots)
    expect(metadata.title).toBe(original.title)
    expect(metadata.openGraph).toMatchObject({
      title: '제목 | Orbs',
      description: '설명',
      locale: 'ko_KR',
      url: original.alternates.canonical,
      images: [{ url: 'https://www.orbs.com/social/dtwap.png', width: 1200, height: 630, alt: '제목' }],
    })
    expect(metadata.twitter).toMatchObject({
      title: '제목 | Orbs',
      description: '설명',
      images: [{ url: 'https://www.orbs.com/social/dtwap.png', alt: '제목' }],
    })
  })

  it('only uses hero artwork for a page that has some', () => {
    expect(marketingSocialImage('/dtwap')?.url).toBe('/social/dtwap.png')
    expect(marketingSocialImage('/contact')).toBeUndefined()
  })
})
