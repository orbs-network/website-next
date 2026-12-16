import { BURN_DICT, type BurnLang } from './burn-dict'

/**
 * The burn tracker's markup, cloned into its shadow root (see `burn-app.js`).
 * Verbatim from the reference's `#bt-tpl` template in `oip10-burn.html` (the
 * same in all three locales), except that its inner `<main>` is a
 * `div.bt-main`: the page's `<main id="main">` already contains it, and two
 * main landmarks is one too many. No rule in the stylesheet targets `main`.
 *
 * Two additions for the loading and unavailable states (16 Dec design QA):
 * `data-chain` and `data-price` on the root, `loading` until the app sets
 * `ready`, `none` (prices, no chart) or `error`, which the stylesheet draws
 * from; and `#chartna`, the compact line that stands in for the chart when
 * there is none to draw.
 *
 * The English text here is what the app's dictionary (`burn-dict.js`, from the
 * reference's `i18n.js`) replaces on mount, through each element's `data-i18n`
 * key; `burnMarkup` makes the same replacement on the server. A constant, never
 * catalog or remote text.
 */
export const BURN_MARKUP = `
<div class="bt-root" data-chain="loading" data-price="loading"><div class="bt-main">
<section class="hero" id="hero"><canvas id="embers" aria-hidden="true"></canvas><div class="glow" aria-hidden="true"></div><div class="hline" aria-hidden="true"></div><div class="wrap">
<p class="eyebrow accent">[ Burn · OIP-10 ]</p>
<h1 data-i18n="title">ORBS Burn Tracker</h1>
<p class="sub" data-i18n="desc">A public record of the OIP-10 weekly ORBS burn.</p>
<p class="sr" id="live" aria-live="polite"></p><div class="stats">
<article class="stat stat-main"><p class="lbl" data-i18n="burnedLbl">Burned under OIP-10</p><p class="val"><span class="num" id="burned">…</span> <small>ORBS</small><span class="tipbox" id="burnedx" role="tooltip" hidden></span></p><p class="hint" id="burnedhint" data-i18n="burnedHint">ORBS sent to the burn address by the Orbs burn controller</p><div class="bar"><span id="progbar"></span></div><p class="hint" id="progtxt" data-i18n="prog">of 507,540,603 ORBS in the program</p></article>
<article class="stat"><p class="lbl" data-i18n="poolLbl">In the burn pool</p><p class="val"><span class="num" id="pool">…</span> <small>ORBS</small><span class="tipbox" id="poolx" role="tooltip" hidden></span></p><p class="hint" id="poolhint" data-i18n="poolHint">Held by the Orbs burn controller, waiting to be burned</p></article>
<article class="stat"><p class="lbl" data-i18n="latestLbl">Latest burn</p><p class="val" id="latest">…</p><p class="hint" id="latesthint" data-i18n="latestHint">Most recent weekly burn</p></article>
<article class="stat"><p class="lbl" data-i18n="countLbl">Burns recorded</p><p class="val" id="count">…</p><p class="hint" id="counthint" data-i18n="countHint">Weekly batches since the program started</p></article>
</div>
</div></section>

<section class="sec" id="history"><div class="wrap">
<div class="head"><div><p class="eyebrow">[ History ]</p><h2 data-i18n="histH">Burn history</h2></div><p class="meta bt-chain"><span class="net"><i class="dot" id="netdot"></i><span id="netlbl"><span class="nl-x">Ethereum </span><span data-i18n="net">mainnet</span></span></span><span class="bt-sep" aria-hidden="true">&middot;</span><span class="meta" id="blockinfo" data-i18n="reading">Reading Ethereum…</span></p></div>
<div class="tablewrap"><table class="tbl"><thead><tr><th data-i18n="thExec">Executed (UTC)</th><th data-i18n="thBurned">ORBS burned</th><th data-i18n="thBlock">Block</th><th data-i18n="thEvidence">Evidence</th></tr></thead><tbody id="rows"><tr><td colspan="4" class="empty" data-i18n="loadingHist">Loading burn history…</td></tr></tbody><tbody id="more" class="more" hidden><tr><td colspan="4"><button type="button" id="morebtn" aria-expanded="false" aria-controls="older"><span></span></button></td></tr></tbody><tbody id="older" hidden></tbody></table></div>
<p class="fine" data-i18n="histFine">Every row is read directly from Ethereum: each transfer of ORBS from the burn controller to the burn address.</p>
</div></section>

<section class="sec alt" id="pricing"><div class="wrap">
<div class="head"><div><p class="eyebrow">[ Pricing ]</p><h2 data-i18n="pricingH">Latest completed pricing week</h2></div><p class="meta" id="weeklbl">…</p></div>
<div class="price-grid">
<div class="pcard">
<div class="kv"><span data-i18n="twapK">Time weighted average ORBS/USD</span><b id="twap">…</b></div>
<div class="kv"><span data-i18n="obsK">Price observations in the week</span><b id="obs">…</b></div>
<div class="kv"><span data-i18n="gapK">Longest gap between observations</span><b id="gap">…</b></div>
<div class="kv"><span data-i18n="covK">Coverage check</span><b id="cov">…</b></div>
<p class="fine" id="pricestatus" data-i18n="srcFine">Source: CoinGecko ORBS/USD hourly observations.</p>
</div>
<figure class="chart"><div id="chart" role="img" data-i18n-aria="chartAria" aria-label="Hourly ORBS/USD price over the pricing week with the time weighted average"></div><p class="cna" id="chartna"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2 13.5h12M3 10.5l3-3.5 2.5 2 2-2.5M12 4l2-2M14 4l-2-2" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/></svg><span data-i18n="chartNa">Price chart unavailable</span></p><figcaption><span class="lg line"></span><span data-i18n="legHourly">Hourly price</span> <span class="lg avg"></span><span data-i18n="legAvg">Time weighted average</span></figcaption></figure>
</div>
</div></section>

<section class="sec" id="how"><div class="wrap">
<div class="head"><div><p class="eyebrow">[ Process ]</p><h2 data-i18n="howH">How it works</h2></div></div>
<ol class="steps">
<li><span class="n">01</span><h3 data-i18n="s1h">The vote</h3><p data-i18n="s1p">OIP-10 passed a Snapshot vote that closed 18 Nov 2026.</p></li>
<li><span class="n">02</span><h3 data-i18n="s2h">The total</h3><p data-i18n="s2p">507,540,603 ORBS will be burned in weekly batches.</p></li>
<li><span class="n">03</span><h3 data-i18n="s3h">The source</h3><p data-i18n="s3p">The ORBS come from the Orbs Long Term Reserves Pool and are held by the Orbs burn controller.</p></li>
<li><span class="n">04</span><h3 data-i18n="s4h">The burn</h3><p data-i18n="s4p">Each week the ORBS go to the dead address and the burn is recorded on Ethereum.</p></li>
</ol>
</div></section>

<section class="sec alt" id="methodology"><div class="wrap">
<div class="head"><div><p class="eyebrow">[ Methodology ]</p><h2 data-i18n="methH">How the weekly amount is calculated</h2></div></div>
<div class="meth">
<ol class="mlist">
<li><span><b data-i18n="m1b">Price the week.</b> <span data-i18n="m1a">Each Tuesday to Tuesday week (UTC) uses hourly ORBS/USD prices from </span><a class="xl" href="https://www.coingecko.com/en/coins/orbs" target="_blank" rel="noopener noreferrer">CoinGecko<svg class="ext" viewBox="0 0 12 12" aria-hidden="true"><path d="M3.5 2.5h6v6M9.5 2.5 2.5 9.5" fill="none" stroke="currentColor" stroke-width="1.3"/></svg></a><span data-i18n="m1c">, with no gap over 2 hours.</span></span></li>
<li><span><b data-i18n="m2b">Average it.</b> <span data-i18n="m2">The hourly prices give one time weighted average price for the week.</span></span></li>
<li><span><b data-i18n="m3b">Set the amount.</b> <span data-i18n="m3">ORBS burned = weekly USD reference ÷ average price. Lower price, more ORBS. Higher price, fewer ORBS.</span></span></li>
<li><span><b data-i18n="m4b">Burn it.</b> <span data-i18n="m4a">The </span><a class="xl" href="https://etherscan.io/address/0x189a5caf060b94961f0d4f3e56ad0d678ebb6c12" target="_blank" rel="noopener noreferrer"><span data-i18n="m4l">Orbs burn controller</span><svg class="ext" viewBox="0 0 12 12" aria-hidden="true"><path d="M3.5 2.5h6v6M9.5 2.5 2.5 9.5" fill="none" stroke="currentColor" stroke-width="1.3"/></svg></a><span data-i18n="m4c"> sends the ORBS to the dead address. Each burn shows in the history above.</span></span></li>
</ol>
<aside class="flow" id="flow"><div class="fhead"><p class="lbl" data-i18n="flowLbl">Worked flow</p><p class="fstep" id="fstep" aria-live="off">Step 1 of 4</p></div>
<ol class="fl">
<li class="fbox"><i>01</i><span data-i18n="f1">Hourly ORBS/USD prices, Tuesday to Tuesday UTC, no gap over 2 hours</span></li>
<li class="fbox"><i>02</i><span data-i18n="f2">Time weighted average price (P)</span></li>
<li class="fbox"><i>03</i><span data-i18n="f3">ORBS amount = weekly USD reference ÷ P</span></li>
<li class="fbox"><i>04</i><span data-i18n="f4">ORBS sent to the dead address, recorded on Ethereum</span></li>
</ol>
</aside>
</div>
<p class="src" data-i18n="methSrc">Methodology follows OIP-10.</p>
</div></section>

<section class="sec" id="control"><div class="wrap">
<div class="head"><div><p class="eyebrow">[ Control ]</p><h2 data-i18n="ctlH">Key addresses</h2></div></div>
<dl class="ctl">
<div class="crow"><dt data-i18n="dtCtl">Orbs burn controller</dt><dd><a class="x-link addr" href="https://etherscan.io/address/0x189a5caf060b94961f0d4f3e56ad0d678ebb6c12" target="_blank" rel="noopener noreferrer" title="0x189a5caf060b94961f0d4f3e56ad0d678ebb6c12"><span class="a-h">0x189a5caf060b94961f0d4f3e56ad0d678e</span><span class="a-t">bb6c12</span></a><button class="copy" type="button" data-i18n="copy" data-copy="0x189a5caf060b94961f0d4f3e56ad0d678ebb6c12">Copy</button></dd></div>
<div class="crow"><dt data-i18n="dtToken">ORBS token</dt><dd><a class="x-link addr" href="https://etherscan.io/token/0xff56cc6b1e6ded347aa0b7676c85ab0b3d08b0fa" target="_blank" rel="noopener noreferrer" title="0xff56cc6b1e6ded347aa0b7676c85ab0b3d08b0fa"><span class="a-h">0xff56cc6b1e6ded347aa0b7676c85ab0b3d</span><span class="a-t">08b0fa</span></a><button class="copy" type="button" data-i18n="copy" data-copy="0xff56cc6b1e6ded347aa0b7676c85ab0b3d08b0fa">Copy</button></dd></div>
<div class="crow"><dt data-i18n="dtBurn">Burn address</dt><dd><a class="x-link addr" href="https://etherscan.io/token/0xff56cc6b1e6ded347aa0b7676c85ab0b3d08b0fa?a=0x000000000000000000000000000000000000dEaD" target="_blank" rel="noopener noreferrer" title="0x000000000000000000000000000000000000dEaD"><span class="a-h">0x0000000000000000000000000000000000</span><span class="a-t">00dEaD</span></a><button class="copy" type="button" data-i18n="copy" data-copy="0x000000000000000000000000000000000000dEaD">Copy</button></dd></div>
</dl>
</div></section>

<section class="sec alt" id="resources"><div class="wrap">
<div class="head"><div><p class="eyebrow">[ Resources ]</p><h2 data-i18n="resH">Resources</h2></div></div>
<ul class="res">
<li><a class="xl" href="https://github.com/orbs-network/OIPs/issues/11" target="_blank" rel="noopener noreferrer"><span data-i18n="r1">OIP-10 proposal</span><svg class="ext" viewBox="0 0 12 12" aria-hidden="true"><path d="M3.5 2.5h6v6M9.5 2.5 2.5 9.5" fill="none" stroke="currentColor" stroke-width="1.3"/></svg></a></li>
<li><a class="xl" href="https://snapshot.box/#/s:orbs-network.eth/proposal/0xd2af1ee80124e22afb73b4f8871f27abdb8c4008335900b2af1387db3abfed0d" target="_blank" rel="noopener noreferrer"><span data-i18n="r2">Snapshot vote result</span><svg class="ext" viewBox="0 0 12 12" aria-hidden="true"><path d="M3.5 2.5h6v6M9.5 2.5 2.5 9.5" fill="none" stroke="currentColor" stroke-width="1.3"/></svg></a></li>
<li><a class="xl" href="https://etherscan.io/address/0x189a5caf060b94961f0d4f3e56ad0d678ebb6c12" target="_blank" rel="noopener noreferrer"><span data-i18n="r3">Orbs burn controller on Etherscan</span><svg class="ext" viewBox="0 0 12 12" aria-hidden="true"><path d="M3.5 2.5h6v6M9.5 2.5 2.5 9.5" fill="none" stroke="currentColor" stroke-width="1.3"/></svg></a></li>
<li><a class="xl" href="https://etherscan.io/token/0xff56cc6b1e6ded347aa0b7676c85ab0b3d08b0fa" target="_blank" rel="noopener noreferrer"><span data-i18n="r4">ORBS token on Etherscan</span><svg class="ext" viewBox="0 0 12 12" aria-hidden="true"><path d="M3.5 2.5h6v6M9.5 2.5 2.5 9.5" fill="none" stroke="currentColor" stroke-width="1.3"/></svg></a></li>
<li><a class="xl" href="https://etherscan.io/token/0xff56cc6b1e6ded347aa0b7676c85ab0b3d08b0fa?a=0x000000000000000000000000000000000000dEaD" target="_blank" rel="noopener noreferrer"><span data-i18n="r5">Burn address on Etherscan</span><svg class="ext" viewBox="0 0 12 12" aria-hidden="true"><path d="M3.5 2.5h6v6M9.5 2.5 2.5 9.5" fill="none" stroke="currentColor" stroke-width="1.3"/></svg></a></li>
<li><a class="xl" id="srclink" href="https://www.coingecko.com/en/coins/orbs" target="_blank" rel="noopener noreferrer"><span data-i18n="r6">Weekly price source response</span><svg class="ext" viewBox="0 0 12 12" aria-hidden="true"><path d="M3.5 2.5h6v6M9.5 2.5 2.5 9.5" fill="none" stroke="currentColor" stroke-width="1.3"/></svg></a></li>
</ul>
</div></section>
</div></div>
`

const escapeText = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

/**
 * `BURN_MARKUP` as the app's `apply()` leaves it in `lang`: each `data-i18n`
 * element's text and each `data-i18n-aria` label from the dictionary, `lang` on
 * the root, and the worked flow's first step label. Rendered by the server, so
 * the Korean and Japanese pages paint in their own language before script and
 * the mount changes no visible text. Every `data-i18n` element in the markup
 * holds text only, which is what lets a pattern stand in for the DOM here
 * (`burn.stories.tsx` checks the result against the app's own pass).
 */
export function burnMarkup(lang: BurnLang): string {
  const t = (key: string, params: Record<string, number> = {}) =>
    (BURN_DICT[lang][key] ?? BURN_DICT.en[key] ?? key).replace(/\{(\w+)\}/g, (m, k: string) =>
      k in params ? String(params[k]) : m
    )
  return BURN_MARKUP.replace('<div class="bt-root" ', `<div class="bt-root" lang="${lang}" `)
    .replace(/(data-i18n="(\w+)"[^>]*>)[^<]*</g, (_, open: string, key: string) => `${open}${escapeText(t(key))}<`)
    .replace(
      /data-i18n-aria="(\w+)" aria-label="[^"]*"/g,
      (_, key: string) => `data-i18n-aria="${key}" aria-label="${escapeText(t(key)).replace(/"/g, '&quot;')}"`
    )
    .replace('>Step 1 of 4<', `>${escapeText(t('step', { i: 1, n: 4 }))}<`)
}
