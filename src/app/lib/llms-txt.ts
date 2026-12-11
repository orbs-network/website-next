import { absoluteUrl, docsUrl, PORTAL_URL } from './site'

/**
 * `/llms.txt` (SPEC RB-24): the reference's file, word for word, with every
 * link built from the site constants rather than written out.
 *
 * Docs links go through `docsUrl`, so the launch switch of `DOCS_ORIGIN` to the
 * final docs host updates this file with the rest of the site; the reference
 * names the temporary docs preview directly. Site pages go through
 * `absoluteUrl` and the partner portal is `PORTAL_URL`. Other external hosts
 * (GitHub, the spot config and skill file, the Playground) stay as they are
 * (SPEC RB-23, "Other external hosts stay").
 */
export function llmsTxt(): string {
  return `# Orbs

> Orbs is trading infrastructure for onchain finance. With dPERPS, anyone can launch their own perps exchange under their own brand: set it up with no code in the partner portal, or build on the full Perps API. Orbs runs pricing, execution, positions, hedging, liquidations and settlement. dSPOT adds spot trading tools through one API: best price swaps, limit orders, TWAP, and stop loss and take profit. Both run on Orbs L3, a decentralized network run by proof of stake validators (Guardians).

dPERPS is for KOLs, trading groups, DEXs, wallets and apps. The exchange owner sets a fee on top of the protocol fee and picks the wallet that receives it. Seven venues run perps on Orbs today across 8+ chains: QuickSwap, THENA, SpookySwap, TrebleSwap, Gryps, Atlantis and Carbon. A new exchange can run on any EVM chain.

For dSPOT, placing an order is gasless; wallets pay normal gas to wrap, approve and cancel. Funds stay in the user's wallet until the trade fills.

## Perps (dPERPS)
- [dPERPS](${absoluteUrl('/dperps/')}): launch a perpetual futures exchange under your brand. Pricing, execution, positions, hedging across multiple liquidity venues, liquidations, settlement and a branded trading interface.
- [Partner portal](${PORTAL_URL}): no code setup. Connect a wallet, pick a network, brand the exchange, set your fee and revenue wallet, fund the trading deposit and submit; the dPERPS team confirms activation.
- [Perps API](${docsUrl('/dperps/api')}): REST and WebSocket for wallets, apps and pros who bring their own front end.

## Spot (dSPOT)
- [dSPOT](${absoluteUrl('/dspot/')}): one API for spot trading. Swap aggregation at the best price (formerly Liquidity Hub), limit orders (dLIMIT), TWAP (dTWAP), stop loss and take profit (dSLTP).
- [Playground](https://swap.orbs.network/dev): try the spot order types live.

## Network
- [Execution Services](${absoluteUrl('/execution-services/')}): run logic beyond smart contracts on Orbs L3.
- [Network overview](${absoluteUrl('/overview/')})

## Docs
- [Orbs docs](${docsUrl('/')}): quickstart and integration guides (new docs site coming soon).
- [GitHub](https://github.com/orbs-network): open source code.
- [Supported chains for dSPOT](https://orbs-network.github.io/spot/config.json): contract config by chain ID.

## AI agent skill
- [Advanced swap orders skill](${absoluteUrl('/ai/skills/spot-advanced-swap-orders/')}): install in Claude Code, Cursor or Codex for limit, stop loss, take profit and TWAP orders.
- [SKILL.md](https://orbs-network.github.io/spot/skill/SKILL.md): the raw skill file.

## Trust
- [Security and audits](${absoluteUrl('/security-and-audits/')})

## Contact
- [Talk to the team](${absoluteUrl('/contact/')}): integration questions and partnerships.

## Optional
- [Newsroom](${absoluteUrl('/blog/')})
- [FAQ](${absoluteUrl('/faq/')})
- [Brand assets](${absoluteUrl('/brand-assets/')})
`
}
