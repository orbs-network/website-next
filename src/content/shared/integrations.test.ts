import { createTranslator, type AbstractIntlMessages } from 'next-intl'
import { describe, expect, it } from 'vitest'
import { CHAINS as HOME_CHAINS } from '@/app/components/rebuild/home/home-model'
import rbEn from '@/i18n/messages/rebuild/en.json'
import rbJa from '@/i18n/messages/rebuild/ja.json'
import rbKo from '@/i18n/messages/rebuild/ko.json'
import { COPY_ARGUMENTS } from '@/i18n/rebuild/compile'
import { textTags } from '@/i18n/rebuild/rich'
import {
  FEATURED_INTEGRATIONS,
  INTEGRATION_COUNTS,
  PERPS_CHAINS,
  PERPS_INTEGRATIONS,
  SPOT_INTEGRATIONS,
  SLTP_INTEGRATIONS,
  INTEGRATION_CHAINS,
  INTEGRATION_PARTNERS,
  SUSHISWAP_SLTP_CHAINS,
  VENUE_CHAINS,
  VENUE_INTEGRATIONS,
  integrationPartner,
} from './integrations'

describe('approved integration inventory', () => {
  it('has unique partners and explicit mappings for each published product list', () => {
    for (const [ids, product] of [
      [SPOT_INTEGRATIONS, 'dspot'],
      [PERPS_INTEGRATIONS, 'dperps'],
      [SLTP_INTEGRATIONS, 'stopLossTakeProfit'],
    ] as const) {
      expect(new Set(ids).size).toBe(ids.length)
      for (const id of ids) {
        const chains = integrationPartner(id)[product]!
        expect(chains.length).toBeGreaterThan(0)
        expect(new Set(chains).size).toBe(chains.length)
        for (const chain of chains) expect(INTEGRATION_CHAINS[chain]).toBeDefined()
      }
    }
  })

  it('does not infer stop loss / take profit on every spot integration', () => {
    expect(SLTP_INTEGRATIONS).toHaveLength(5)
    expect(integrationPartner('pancakeswap').stopLossTakeProfit).toBeUndefined()
    for (const id of SLTP_INTEGRATIONS) {
      const partner = integrationPartner(id)
      for (const chain of partner.stopLossTakeProfit!) expect(partner.dspot).toContain(chain)
    }
  })

  it('sources the SushiSwap rollout from its stop loss / take profit chains', () => {
    // These lists currently contain the same chains; identity catches a general-spot source regression.
    expect(SUSHISWAP_SLTP_CHAINS).toBe(INTEGRATION_PARTNERS.sushiswap.stopLossTakeProfit)
  })

  it('keeps historical and upcoming entries out of the production chain lists', () => {
    const names = SPOT_INTEGRATIONS.map((id) => integrationPartner(id).name)
    for (const name of [
      'Omni',
      'Pangolin',
      'Tea-Fi',
      'BaseSwap',
      'ArbiDex',
      'SpiritSwap',
      'Chronos',
      'Fenix Finance',
      'IntentX',
      'SyncSwap',
      'New Era',
      'Ocelex',
    ]) {
      expect(names).not.toContain(name)
    }
    expect(Object.values(INTEGRATION_CHAINS).map((chain) => chain.name)).not.toContain('Fantom')
    expect(integrationPartner('spookyswap').dspot).toEqual(['sonic'])
  })

  it('puts Carbon first and gives every featured partner an approved logo', () => {
    expect(PERPS_INTEGRATIONS[0]).toBe('carbon')
    expect(integrationPartner('carbon').dperps).toEqual(['base', 'arbitrum'])
    expect(FEATURED_INTEGRATIONS).toHaveLength(6)
    for (const id of FEATURED_INTEGRATIONS) expect(integrationPartner(id).logo).toBeDefined()
    expect(Object.keys(INTEGRATION_CHAINS)).toHaveLength(14)
  })

  it('lists no chain that no venue runs on', () => {
    expect(VENUE_CHAINS).toEqual(Object.keys(INTEGRATION_CHAINS))
  })
})

/**
 * The counts the copy quotes (review of 14 December 2026, P2): computed from
 * the lists above, and passed to every rebuild message that names them.
 */
describe('derived integration counts', () => {
  it('counts dPERPS as 7 DEXs on 8 chains, and every venue and chain once', () => {
    expect(INTEGRATION_COUNTS).toEqual({ venueCount: 18, chainCount: 14, perpsVenueCount: 7, perpsChainCount: 8 })
    expect(VENUE_INTEGRATIONS).toEqual([...new Set([...SPOT_INTEGRATIONS, ...PERPS_INTEGRATIONS])])
  })

  it('names the same perps chains as the home page draws', () => {
    expect(PERPS_CHAINS.map((id) => INTEGRATION_CHAINS[id].name).sort()).toEqual(
      HOME_CHAINS.map((chain) => chain.name).sort()
    )
  })

  it('offers the copy exactly the arguments the compiler lets through', () => {
    expect(Object.keys(INTEGRATION_COUNTS).sort()).toEqual([...COPY_ARGUMENTS].sort())
  })

  const CATALOGS = { en: rbEn, ko: rbKo, ja: rbJa }
  const QUOTED: [ns: string, key: string, count: keyof typeof INTEGRATION_COUNTS][] = [
    ['common', 'footer.blurb', 'venueCount'],
    ['common', 'footer.blurb', 'chainCount'],
    ['home', 'proof.venues', 'perpsVenueCount'],
    ['home', 'proof.chainsLabel', 'perpsChainCount'],
    ['dperps', 'econ.whereNote', 'perpsChainCount'],
    ['institutional', 'proof.line', 'venueCount'],
    ['brand-assets', 'messaging.boilerplate.text', 'venueCount'],
    ['brand-assets', 'messaging.boilerplate.text', 'chainCount'],
  ]

  it.each(['en', 'ko', 'ja'] as const)('renders the counts into the %s copy', (locale) => {
    for (const [ns, key, count] of QUOTED) {
      const m = [ns, ...key.split('.')].reduce<unknown>(
        (o, k) => (o as Record<string, unknown>)[k],
        CATALOGS[locale] as unknown as AbstractIntlMessages
      )
      const text = createTranslator({ locale, messages: { m: String(m) } }).markup('m', textTags(locale, ns, key))
      expect(text, `${locale} ${ns}.${key}`).toContain(String(INTEGRATION_COUNTS[count]))
      expect(text, `${locale} ${ns}.${key}`).not.toMatch(/[{}]|30\+|10\+|8\+/)
    }
  })
})
