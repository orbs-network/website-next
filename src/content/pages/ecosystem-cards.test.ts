import { join } from 'node:path'
import sharp from 'sharp'
import { describe, expect, it } from 'vitest'
import {
  INTEGRATION_CHAINS,
  PERPS_INTEGRATIONS,
  SPOT_INTEGRATIONS,
  SLTP_INTEGRATIONS,
} from '@/content/shared/integrations'
import { DSPOT_FEATURES, ECOSYSTEM_CARDS, type EcosystemCategory } from './ecosystem-cards'

describe('published ecosystem cards', () => {
  it('deduplicates multi-product venues without changing the approved product membership', () => {
    expect(ECOSYSTEM_CARDS).toHaveLength(38)
    expect(new Set(ECOSYSTEM_CARDS.map((card) => card.id)).size).toBe(38)
    for (const [category, ids] of Object.entries({
      dperps: PERPS_INTEGRATIONS,
      dspot: SPOT_INTEGRATIONS,
    })) {
      const actual = ECOSYSTEM_CARDS.filter((card) => card.categories.includes(category as EcosystemCategory)).map(
        (card) => card.id.replace('partner:', '')
      )
      expect(actual.toSorted()).toEqual([...ids].sort())
    }
    expect(ECOSYSTEM_CARDS.filter((card) => card.categories.includes('dperps'))[0].name).toBe('Carbon')
    expect(ECOSYSTEM_CARDS.filter((card) => card.categories.includes('chains')).map((card) => card.name)).toEqual(
      Object.values(INTEGRATION_CHAINS).map((chain) => chain.name)
    )
    expect(ECOSYSTEM_CARDS.filter((card) => card.categories.includes('liquidity')).map((card) => card.name)).toEqual([
      'Velora',
      'OpenOcean',
      'KyberSwap',
      'Lumia',
      'Fly',
    ])
    expect(ECOSYSTEM_CARDS.filter((card) => card.categories.includes('tools')).map((card) => card.name)).toEqual([
      'TradingView',
    ])
  })

  it('gives dSPOT venues their dSPOT features, and only the ones on record', () => {
    expect(DSPOT_FEATURES).toEqual(['swapAggregator', 'dlimit', 'dtwap', 'dsltp'])
    const sltp = ECOSYSTEM_CARDS.filter((card) => card.features?.includes('dsltp')).map((card) =>
      card.id.replace('partner:', '')
    )
    expect(sltp.toSorted()).toEqual([...SLTP_INTEGRATIONS].sort())
    for (const card of ECOSYSTEM_CARDS) {
      if (card.features) expect(card.categories, card.name).toContain('dspot')
    }
  })

  it('links directly to project profiles, with the Carbon venue identity kept distinct', () => {
    // TradingView links its own site (its attribution), Robinhood Chain its official page: it has no X profile of its own.
    const ownSites: Record<string, string> = {
      TradingView: 'https://www.tradingview.com/',
      'Robinhood Chain': 'https://robinhood.com/us/en/chain/',
    }
    for (const card of ECOSYSTEM_CARDS.filter((card) => card.name !== 'DragonSwap')) {
      if (ownSites[card.name]) expect(card.xUrl, card.name).toBe(ownSites[card.name])
      else expect(card.xUrl, card.name).toMatch(/^https:\/\/x\.com\/[A-Za-z0-9_]+$/)
    }
    expect(ECOSYSTEM_CARDS.find((card) => card.name === 'Carbon')?.xUrl).toBe('https://x.com/CarbonTerminal')
  })

  it('keeps the DragonSwap card without a link (DEC-5)', () => {
    const card = ECOSYSTEM_CARDS.find((card) => card.name === 'DragonSwap')
    expect(card).toBeDefined()
    expect(card?.xUrl).toBeUndefined()
    expect(JSON.stringify(ECOSYSTEM_CARDS)).not.toContain('saphyre_xyz')
  })

  // Every logo sits on a light tile, in the dark theme too (SPEC RB-15).
  it('ships real assets with visible ink on white cards', async () => {
    for (const card of ECOSYSTEM_CARDS) {
      const image = sharp(join(process.cwd(), 'public', card.logo.src))
      const meta = await image.metadata()
      expect(meta.width, card.name).toBe(card.logo.width)
      expect(meta.height, card.name).toBe(Math.round(card.logo.height))
      const { data } = await image
        .resize({ width: 96, height: 96, fit: 'inside' })
        .flatten({ background: '#ffffff' })
        .removeAlpha()
        .raw()
        .toBuffer({ resolveWithObject: true })
      let ink = 0
      for (let i = 0; i < data.length; i += 3) if (Math.min(data[i], data[i + 1], data[i + 2]) < 200) ink++
      expect(ink, card.name).toBeGreaterThan(20)
    }
  })
  it('preserves coloured artwork instead of applying monochrome filters', async () => {
    const expectedColour = [
      'partner:pancakeswap',
      'partner:sushiswap',
      'partner:quickswap',
      'partner:spookyswap',
      'partner:thena',
      'partner:swapx',
      'chain:ethereum',
      'chain:bnb',
      'chain:polygon',
      'chain:base',
      'chain:arbitrum',
      'chain:linea',
      'chain:avalanche',
      'chain:flare',
    ]
    for (const id of expectedColour) {
      const card = ECOSYSTEM_CARDS.find((card) => card.id === id)!
      const { data } = await sharp(join(process.cwd(), 'public', card.logo.src))
        .resize({ width: 96, height: 96, fit: 'inside' })
        .ensureAlpha()
        .raw()
        .toBuffer({ resolveWithObject: true })
      let coloured = 0
      for (let i = 0; i < data.length; i += 4) {
        if (
          data[i + 3] >= 128 &&
          Math.max(data[i], data[i + 1], data[i + 2]) - Math.min(data[i], data[i + 1], data[i + 2]) > 40
        )
          coloured++
      }
      expect(coloured, id).toBeGreaterThan(20)
    }
  })
})
