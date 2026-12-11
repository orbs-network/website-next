import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import sharp from 'sharp'
import { describe, expect, it } from 'vitest'
import sources from './social-images.json'
import { MARKETING_PAGE_PATHS } from './pages'
import { HERO_GRAPHICS } from './shared/hero-graphics'
import { TON_ACCESS_IMAGES } from './pages/ton-access'
import { TON_VOTE_IMAGES } from './pages/ton-vote'
import { NOTIFICATION_IMAGES } from './pages/notifications'
import { REBUILD_SHARE, rebuildShareImage } from '@/app/lib/rebuild-share'
import { LOCALES } from '@/i18n/locales'

describe('shareable hero artwork', () => {
  it('tracks the artwork actually used by page heroes, for pages not yet rebuilt', () => {
    const expected = {
      '/dtwap': HERO_GRAPHICS.dtwap.src,
      '/dlimit': HERO_GRAPHICS.dlimit.src,
      '/dsltp': HERO_GRAPHICS.dsltp.src,
      '/liquidity-hub': HERO_GRAPHICS.liquidityHub.src,
      '/ai/skills': HERO_GRAPHICS.aiSkills.src,
      '/venues': HERO_GRAPHICS.venues.src,
      '/notifications': NOTIFICATION_IMAGES.hero,
      '/ton-access': TON_ACCESS_IMAGES.hero,
      '/ton-vote': TON_VOTE_IMAGES.hero,
      '/tetra-orbs-staking-wallet-tutorial': '/archives/tetra/bg.jpeg',
    }
    expect(Object.fromEntries(Object.entries(sources).map(([path, image]) => [path, image.source]))).toEqual(expected)
  })

  it.each(Object.entries(sources))('ships a nonblank crawler-compatible PNG for %s', async (path, image) => {
    expect(MARKETING_PAGE_PATHS).toContain(path)
    await readFile(resolve(process.cwd(), `public${image.source}`))
    const buffer = await readFile(resolve(process.cwd(), `public/social${path}.png`))
    expect(buffer.length).toBeLessThan(5_000_000)
    const png = sharp(buffer)
    const metadata = await png.metadata()
    expect([metadata.format, metadata.width, metadata.height]).toEqual(['png', 1200, 630])
    const stats = await png.stats()
    expect(stats.isOpaque).toBe(true)
    expect(stats.channels.some((channel) => channel.stdev > 5)).toBe(true)
  })

  it.each(Object.entries(sources))('keeps %s off the rebuilt pages, which have per-locale images', (path) => {
    expect(REBUILD_SHARE).not.toHaveProperty(path)
  })
})

/** RB-24: one share image per rebuilt page and locale, from the hand-off's `assets/og/`. */
describe('rebuilt page share images', () => {
  const cases = Object.keys(REBUILD_SHARE).flatMap((path) => LOCALES.map((locale) => [path, locale] as const))

  it('covers all fifteen rebuilt pages in every locale', () => {
    expect(cases).toHaveLength(45)
  })

  it.each(cases)('ships a 1200x630 opaque PNG for %s in %s', async (path, locale) => {
    const { url } = rebuildShareImage(path, locale)
    const buffer = await readFile(resolve(process.cwd(), `public${url}`))
    expect(buffer.length).toBeLessThan(500_000)
    const png = sharp(buffer)
    const metadata = await png.metadata()
    expect([metadata.format, metadata.width, metadata.height]).toEqual(['png', 1200, 630])
    const stats = await png.stats()
    expect(stats.isOpaque).toBe(true)
    expect(stats.channels.some((channel) => channel.stdev > 5)).toBe(true)
  })

  it('gives each locale its own image', async () => {
    for (const path of Object.keys(REBUILD_SHARE)) {
      const files = await Promise.all(
        LOCALES.map((locale) => readFile(resolve(process.cwd(), `public${rebuildShareImage(path, locale).url}`)))
      )
      expect(new Set(files.map((file) => file.toString('base64'))).size).toBe(LOCALES.length)
    }
  })
})
