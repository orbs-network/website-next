/**
 * The OIP-10 burn tracker app, mounted into its `#bt-host` shadow root (SPEC
 * RB-19).
 *
 * Three blocks from the reference, in the order its page runs them:
 *
 *  1. The "Show all N burns" toggle, from the reference's inline mount script.
 *     Its two labels come from the rebuild catalog (`rb.common.script`), passed
 *     in, where the reference read them from its site dictionary.
 *  2. The app's dictionary, from the reference's `assets/burn/i18n.js`. The
 *     language follows the page's `<html lang>`.
 *  3. The app, from the reference's `assets/burn/app.js`. Its data code (RPC
 *     reads through `/api/oip10-burn/rpc/`, prices through
 *     `/api/oip10-burn/prices/`, and all their validation) is the reference's,
 *     which is today's `public/oip10-burn/app.js` unchanged: the reference's
 *     only changes are UI (shadow root scoping, theme, no top bar or footer).
 *
 * Both reference files are kept as written, reformatted only. Changes:
 *
 *  - Theme follows the site toggle: next-themes puts `class="dark"` on
 *    `<html>`, where the reference's site set `data-theme`.
 *  - Teardown. The reference runs once per page load; here the page can be left
 *    and re-entered without one, so `mountBurnTracker` takes an AbortSignal.
 *    Listeners on `window` and `document` take it, and the timer, frame,
 *    observer and fetch functions the app calls are wrapped below (same names,
 *    so the app's code is untouched) to stop once it fires. In particular the
 *    wrapped `fetch` aborts a request in flight and never settles after
 *    teardown, so the poll and any retry loop end there instead of reading
 *    Ethereum for a page that is gone. While mounted they behave exactly as
 *    the browser's own. The host and its shadow root are removed, and the
 *    globals the app publishes deleted.
 */
import { BURN_CSS } from './burn-styles'
import { BURN_MARKUP } from './burn-markup'

/**
 * @param {HTMLElement} container holding the server-rendered `#bt-host`, or
 *   where to add one
 * @param {AbortSignal} signal aborting it tears the app down
 * @param {{ showAll: string, showLatest: string }} labels the history toggle's
 *   labels, in the page's language; `{n}` in `showAll` is the burn count
 */
export function mountBurnTracker(container, signal, labels) {
  /*
    The host and shadow root the server rendered (`burn-tracker.tsx`), so the
    app lays out before script and does not push the footer down when it
    mounts (SPEC RB-27, CLS). Without one, as after a client-side navigation,
    where `<template shadowrootmode>` set through innerHTML stays a template,
    a new host replaces it.

    Either way a host serves one mount and is removed on teardown, so nothing
    from a previous mount (listeners on the shadow root, a late response) can
    reach the next one: React runs an effect twice in development.
  */
  var host = container.querySelector('#bt-host')
  var R = host && host.shadowRoot
  if (!R) {
    if (host) host.remove()
    host = document.createElement('div')
    host.id = 'bt-host'
    container.appendChild(host)
    R = host.attachShadow({ mode: 'open' })
    R.innerHTML = '<style>' + BURN_CSS + '</style>' + BURN_MARKUP
  }
  var BT = R.querySelector('.bt-root')

  /* Teardown: see the module comment. */
  var untilLeft = { signal: signal }
  var alive = function () {
    return !signal.aborted
  }
  /* The globals the app publishes (its dictionary, two debug hooks) hold this mount's state. */
  signal.addEventListener('abort', function () {
    host.remove()
    delete window.OIP10I18N
    delete window.__burnT
    delete window.__burnCT
  })
  var setTimeout = function (f, ms) {
    return window.setTimeout(function () {
      if (alive()) f()
    }, ms)
  }
  var setInterval = function (f, ms) {
    var id = window.setInterval(f, ms)
    signal.addEventListener('abort', function () {
      window.clearInterval(id)
    })
    return id
  }
  var requestAnimationFrame = function (f) {
    return window.requestAnimationFrame(function (now) {
      if (alive()) f(now)
    })
  }
  /*
    Teardown aborts a request in flight, alongside the request's own timeout
    signal, and its result is dropped: never settling, the app's continuation
    does not run.
  */
  var never = function () {
    return new Promise(function () {})
  }
  /*
    A signal that aborts with either, and `done` to call once the request is
    finished with. Where `AbortSignal.any` is missing (Safari before 17.4),
    the joined controller sits in `live`, which teardown aborts with one
    listener, until its response body has been read: a body can stall after
    the headers arrive, and the request's own timeout is cleared only once
    `res.json()` settles.
  */
  var live = new Set()
  signal.addEventListener('abort', function () {
    live.forEach(function (ctl) {
      ctl.abort()
    })
  })
  var noop = function () {}
  var joined = function (own) {
    if (AbortSignal.any) return { signal: AbortSignal.any([own, signal]), done: noop }
    var ctl = new AbortController()
    var stop = function () {
      ctl.abort()
    }
    if (own.aborted) stop()
    else own.addEventListener('abort', stop)
    live.add(ctl)
    return {
      signal: ctl.signal,
      done: function () {
        live.delete(ctl)
      },
    }
  }
  var fetch = function (input, init) {
    if (!alive()) return never()
    var own = init && init.signal
    var join = own ? joined(own) : { signal: signal, done: noop }
    return window.fetch(input, Object.assign({}, init, { signal: join.signal })).then(
      function (res) {
        if (!alive() || !res.ok) join.done()
        if (!alive()) return never()
        if (res.ok) {
          // The app reads bodies only with json(), and only from an ok response.
          var json = res.json
          res.json = function () {
            return json.call(res).finally(join.done)
          }
        }
        return res
      },
      function (err) {
        join.done()
        if (alive()) throw err
        return never()
      }
    )
  }
  var stopOnAbort = function (Base) {
    return class extends Base {
      constructor(callback, options) {
        super(callback, options)
        signal.addEventListener('abort', () => this.disconnect())
      }
    }
  }
  var MutationObserver = stopOnAbort(window.MutationObserver)
  var IntersectionObserver = window.IntersectionObserver && stopOnAbort(window.IntersectionObserver)

  /* 1. The history toggle (reference inline mount script). */
  ;(function () {
    var T = function (s, o) {
      return o
        ? s.replace(/\{(\w+)\}/g, function (m, k) {
            return k in o ? String(o[k]) : m
          })
        : s
    }
    var rows = R.getElementById('rows'),
      wrap = rows && rows.closest('.tablewrap'),
      open = false,
      box = null
    function clip() {
      var n = rows.querySelectorAll('tr').length,
        data = !rows.querySelector('td.empty')
      if (!data || n <= 5) {
        rows.classList.remove('bt-clip')
        if (box) box.hidden = true
        return
      }
      if (!box) {
        box = document.createElement('div')
        box.className = 'bt-more'
        box.innerHTML = '<button type="button"></button>'
        wrap.after(box)
        box.firstChild.addEventListener('click', function () {
          open = !open
          clip()
          if (!open) wrap.scrollIntoView({ block: 'nearest' })
        })
      }
      box.hidden = false
      rows.classList.toggle('bt-clip', !open)
      box.firstChild.textContent = open ? T(labels.showLatest) : T(labels.showAll, { n })
      box.firstChild.setAttribute('aria-expanded', open)
    }
    if (rows && wrap && window.MutationObserver) {
      new MutationObserver(clip).observe(rows, { childList: true })
      clip()
    }
  })()

  /* 2. The dictionary (reference assets/burn/i18n.js). */
  ;(function () {
    'use strict'
    var D = {
      en: {
        title: 'ORBS Burn Tracker',
        desc: 'A public record of the OIP-10 weekly ORBS burn.',
        skip: 'Skip to burn history',
        tag: 'Burn Tracker',
        net: 'mainnet',
        langLabel: 'Language',
        themeDark: 'Switch to dark mode',
        themeLight: 'Switch to light mode',
        burnedLbl: 'Burned under OIP-10',
        burnedHint: 'ORBS sent to the burn address by the Orbs burn controller',
        prog: 'of 507,540,603 ORBS in the program',
        progDyn: '{pct}% of 507,540,603 ORBS in the program',
        poolLbl: 'In the burn pool',
        poolHint: 'Held by the Orbs burn controller, waiting to be burned',
        latestLbl: 'Latest burn',
        latestHint: 'Most recent weekly burn',
        countLbl: 'Burns recorded',
        countHint: 'Weekly batches since the program started',
        histH: 'Burn history',
        reading: 'Reading Ethereum\u2026',
        thExec: 'Executed (UTC)',
        thBurned: 'ORBS burned',
        thBlock: 'Block',
        thEvidence: 'Evidence',
        loadingHist: 'Loading burn history\u2026',
        histFine:
          'Every row is read directly from Ethereum: each transfer of ORBS from the burn controller to the burn address.',
        pricingH: 'Latest completed pricing week',
        twapK: 'Time weighted average ORBS/USD',
        obsK: 'Price observations in the week',
        gapK: 'Longest gap between observations',
        covK: 'Coverage check',
        srcFine: 'Source: CoinGecko ORBS/USD hourly observations.',
        chartAria: 'Hourly ORBS/USD price over the pricing week with the time weighted average',
        legHourly: 'Hourly price',
        legAvg: 'Time weighted average',
        howH: 'How it works',
        s1h: 'The vote',
        s1p: 'OIP-10 passed a Snapshot vote that closed Nov 18, 2026.',
        s2h: 'The total',
        s2p: '507,540,603 ORBS will be burned in weekly batches.',
        s3h: 'The source',
        s3p: 'The ORBS come from the Orbs Long Term Reserves Pool and are held by the Orbs burn controller.',
        s4h: 'The burn',
        s4p: 'Each week the ORBS go to the dead address and the burn is recorded on Ethereum.',
        methH: 'How the weekly amount is calculated',
        m1b: 'Price the week.',
        m1a: 'Each Tuesday to Tuesday week (UTC) uses hourly ORBS/USD prices from ',
        m1c: ', with no gap over 2 hours.',
        m2b: 'Average it.',
        m2: 'The hourly prices give one time weighted average price for the week.',
        m3b: 'Set the amount.',
        m3: 'ORBS burned = weekly USD reference \xF7 average price. Lower price, more ORBS. Higher price, fewer ORBS.',
        m4b: 'Burn it.',
        m4a: 'The ',
        m4l: 'Orbs burn controller',
        m4c: ' sends the ORBS to the dead address. Each burn shows in the history above.',
        flowLbl: 'Worked flow',
        step: 'Step {i} of {n}',
        steps: '{n} steps',
        f1: 'Hourly ORBS/USD prices, Tuesday to Tuesday UTC, no gap over 2 hours',
        f2: 'Time weighted average price (P)',
        f3: 'ORBS amount = weekly USD reference \xF7 P',
        f4: 'ORBS sent to the dead address, recorded on Ethereum',
        methSrc: 'Methodology follows OIP-10.',
        ctlH: 'Key addresses',
        dtCtl: 'Orbs burn controller',
        dtToken: 'ORBS token',
        dtBurn: 'Burn address',
        copy: 'Copy',
        copied: 'Copied',
        resH: 'Resources',
        r1: 'OIP-10 proposal',
        r2: 'Snapshot vote result',
        r3: 'Orbs burn controller on Etherscan',
        r4: 'ORBS token on Etherscan',
        r5: 'Burn address on Etherscan',
        r6: 'Weekly price source response',
        foot: 'Read only. Data from Ethereum mainnet and CoinGecko.',
        nfPool: 'Not funded yet. Burns begin once 507,540,603 ORBS are sent to the Orbs burn controller.',
        nfCount: 'Not funded yet. Weekly batches start once the program is funded.',
        nfBurned: 'Not funded yet. Nothing has been burned under OIP-10 so far.',
        viewTx: 'View transaction',
        viewExec: 'View execution',
        noneYet: 'None yet',
        firstNf: 'Not funded yet. The first weekly burn will appear here.',
        first: 'The first weekly burn will appear here',
        noBurns: 'No burns yet. The first weekly burn will appear here after it is executed.',
        blockPre: 'Data read from Ethereum at block ',
        blockPost: '',
        week: '{s} to {e} \xB7 Tuesday 00:00 UTC',
        hours: '{h} hours',
        notYet: 'Not available yet',
        waitFinal: 'Waiting for the final hourly price',
        justClosed: 'The pricing week just closed. The final hourly price usually appears within about an hour.',
        na: 'Not available',
        incomplete: 'Incomplete',
        failCov: 'The price observations for this week do not pass the coverage check.',
        complete: 'Complete',
        srcDyn: 'Source: CoinGecko ORBS/USD hourly observations{x}.',
        stale: ' (showing the last loaded response; refresh failed)',
        unavail: 'Unavailable',
        histErr: 'Burn history could not be loaded right now. Refresh to try again.',
        priceErr: 'The price source could not be reached right now. Refresh later to try again.',
        days: 'Tue,Wed,Thu,Fri,Sat,Sun,Mon',
      },
      ko: {
        title: 'ORBS \uC18C\uAC01 \uD2B8\uB798\uCEE4',
        desc: 'OIP-10\uC5D0 \uB530\uB978 \uC8FC\uAC04 ORBS \uC18C\uAC01\uC758 \uACF5\uAC1C \uAE30\uB85D\uC785\uB2C8\uB2E4.',
        skip: '\uC18C\uAC01 \uB0B4\uC5ED\uC73C\uB85C \uAC74\uB108\uB6F0\uAE30',
        tag: '\uC18C\uAC01 \uD2B8\uB798\uCEE4',
        net: '\uBA54\uC778\uB137',
        langLabel: '\uC5B8\uC5B4',
        themeDark: '\uB2E4\uD06C \uBAA8\uB4DC\uB85C \uC804\uD658',
        themeLight: '\uB77C\uC774\uD2B8 \uBAA8\uB4DC\uB85C \uC804\uD658',
        burnedLbl: 'OIP-10 \uB204\uC801 \uC18C\uAC01\uB7C9',
        burnedHint:
          'Orbs \uC18C\uAC01 \uCEE8\uD2B8\uB864\uB7EC\uAC00 \uC18C\uAC01 \uC8FC\uC18C\uB85C \uC804\uC1A1\uD55C ORBS',
        prog: '\uD504\uB85C\uADF8\uB7A8 \uCD1D\uB7C9 507,540,603 ORBS \uAE30\uC900',
        progDyn: '\uD504\uB85C\uADF8\uB7A8 \uCD1D\uB7C9 507,540,603 ORBS \uC911 {pct}%',
        poolLbl: '\uC18C\uAC01 \uB300\uAE30 \uBB3C\uB7C9',
        poolHint:
          'Orbs \uC18C\uAC01 \uCEE8\uD2B8\uB864\uB7EC\uAC00 \uBCF4\uC720 \uC911\uC774\uBA70 \uC18C\uAC01\uC744 \uAE30\uB2E4\uB9AC\uB294 ORBS',
        latestLbl: '\uCD5C\uADFC \uC18C\uAC01',
        latestHint: '\uAC00\uC7A5 \uCD5C\uADFC\uC758 \uC8FC\uAC04 \uC18C\uAC01',
        countLbl: '\uC18C\uAC01 \uD69F\uC218',
        countHint:
          '\uD504\uB85C\uADF8\uB7A8 \uC2DC\uC791 \uC774\uD6C4 \uC9D1\uD589\uB41C \uC8FC\uAC04 \uC18C\uAC01 \uD69F\uC218',
        histH: '\uC18C\uAC01 \uB0B4\uC5ED',
        reading: 'Ethereum \uB370\uC774\uD130 \uC870\uD68C \uC911\u2026',
        thExec: '\uC2E4\uD589 \uC77C\uC2DC (UTC)',
        thBurned: '\uC18C\uAC01\uB41C ORBS',
        thBlock: '\uBE14\uB85D',
        thEvidence: '\uC99D\uBE59',
        loadingHist: '\uC18C\uAC01 \uB0B4\uC5ED\uC744 \uBD88\uB7EC\uC624\uB294 \uC911\u2026',
        histFine:
          '\uBAA8\uB4E0 \uD589\uC740 Ethereum\uC5D0\uC11C \uC9C1\uC811 \uC870\uD68C\uD55C \uB370\uC774\uD130\uB85C, \uC18C\uAC01 \uCEE8\uD2B8\uB864\uB7EC\uC5D0\uC11C \uC18C\uAC01 \uC8FC\uC18C\uB85C \uC804\uC1A1\uB41C ORBS \uB0B4\uC5ED\uC744 \uD558\uB098\uC529 \uBCF4\uC5EC\uC90D\uB2C8\uB2E4.',
        pricingH: '\uAC00\uC7A5 \uCD5C\uADFC \uC644\uB8CC\uB41C \uAC00\uACA9 \uC0B0\uC815 \uC8FC\uAC04',
        twapK: 'ORBS/USD \uC2DC\uAC04\uAC00\uC911\uD3C9\uADE0\uAC00\uACA9 (TWAP)',
        obsK: '\uC8FC\uAC04 \uAC00\uACA9 \uAD00\uCE21 \uD69F\uC218',
        gapK: '\uAD00\uCE21 \uAC04 \uCD5C\uB300 \uAC04\uACA9',
        covK: '\uAC00\uACA9 \uB370\uC774\uD130 \uCDA9\uC871 \uC5EC\uBD80',
        srcFine: '\uCD9C\uCC98: CoinGecko ORBS/USD \uC2DC\uAC04\uBCC4 \uAD00\uCE21 \uB370\uC774\uD130.',
        chartAria:
          '\uAC00\uACA9 \uC0B0\uC815 \uC8FC\uAC04\uC758 \uC2DC\uAC04\uBCC4 ORBS/USD \uAC00\uACA9\uACFC \uC2DC\uAC04\uAC00\uC911\uD3C9\uADE0\uAC00\uACA9',
        legHourly: '\uC2DC\uAC04\uBCC4 \uAC00\uACA9',
        legAvg: '\uC2DC\uAC04\uAC00\uC911\uD3C9\uADE0\uAC00\uACA9',
        howH: '\uC791\uB3D9 \uBC29\uC2DD',
        s1h: '\uD22C\uD45C',
        s1p: 'OIP-10\uC740 2026\uB144 11\uC6D4 18\uC77C \uB9C8\uAC10\uB41C Snapshot \uD22C\uD45C\uC5D0\uC11C \uD1B5\uACFC\uB418\uC5C8\uC2B5\uB2C8\uB2E4.',
        s2h: '\uCD1D\uB7C9',
        s2p: '\uCD1D 507,540,603 ORBS\uAC00 \uB9E4\uC8FC \uB098\uB204\uC5B4 \uC18C\uAC01\uB429\uB2C8\uB2E4.',
        s3h: '\uC7AC\uC6D0',
        s3p: '\uC18C\uAC01\uB418\uB294 ORBS\uB294 Orbs \uC7A5\uAE30 \uC900\uBE44\uAE08 \uD480\uC5D0\uC11C \uB098\uC624\uBA70, Orbs \uC18C\uAC01 \uCEE8\uD2B8\uB864\uB7EC\uAC00 \uBCF4\uC720\uD569\uB2C8\uB2E4.',
        s4h: '\uC18C\uAC01',
        s4p: '\uB9E4\uC8FC ORBS\uAC00 \uC18C\uAC01 \uC8FC\uC18C\uB85C \uC804\uC1A1\uB418\uBA70, \uC18C\uAC01 \uB0B4\uC5ED\uC740 \uC774\uB354\uB9AC\uC6C0\uC5D0 \uAE30\uB85D\uB429\uB2C8\uB2E4.',
        methH: '\uC8FC\uAC04 \uC18C\uAC01\uB7C9 \uC0B0\uC815 \uBC29\uC2DD',
        m1b: '\uC8FC\uAC04 \uAC00\uACA9 \uC0B0\uC815.',
        m1a: '\uD654\uC694\uC77C\uBD80\uD130 \uB2E4\uC74C \uD654\uC694\uC77C\uAE4C\uC9C0(UTC) \uD55C \uC8FC \uB2E8\uC704\uB85C ',
        m1c: '\uC758 \uC2DC\uAC04\uBCC4 ORBS/USD \uAC00\uACA9\uC744 \uC0AC\uC6A9\uD558\uBA70, \uAD00\uCE21 \uAC04\uACA9\uC740 2\uC2DC\uAC04\uC744 \uB118\uC9C0 \uC54A\uC544\uC57C \uD569\uB2C8\uB2E4.',
        m2b: '\uD3C9\uADE0 \uC0B0\uCD9C.',
        m2: '\uC2DC\uAC04\uBCC4 \uAC00\uACA9\uC744 \uBC14\uD0D5\uC73C\uB85C \uD574\uB2F9 \uC8FC\uC758 \uC2DC\uAC04\uAC00\uC911\uD3C9\uADE0\uAC00\uACA9(TWAP)\uC744 \uC0B0\uCD9C\uD569\uB2C8\uB2E4.',
        m3b: '\uC18C\uAC01\uB7C9 \uACB0\uC815.',
        m3: '\uC18C\uAC01 ORBS \uC218\uB7C9 = \uC8FC\uAC04 USD \uAE30\uC900 \uAE08\uC561 \xF7 \uD3C9\uADE0 \uAC00\uACA9. \uAC00\uACA9\uC774 \uB0AE\uC73C\uBA74 \uB354 \uB9CE\uC740 ORBS\uAC00, \uAC00\uACA9\uC774 \uB192\uC73C\uBA74 \uB354 \uC801\uC740 ORBS\uAC00 \uC18C\uAC01\uB429\uB2C8\uB2E4.',
        m4b: '\uC18C\uAC01 \uC2E4\uD589.',
        m4a: '',
        m4l: 'Orbs \uC18C\uAC01 \uCEE8\uD2B8\uB864\uB7EC',
        m4c: '\uAC00 ORBS\uB97C \uC18C\uAC01 \uC8FC\uC18C\uB85C \uC804\uC1A1\uD569\uB2C8\uB2E4. \uAC01 \uC18C\uAC01 \uB0B4\uC5ED\uC740 \uC704\uC5D0 \uD45C\uC2DC\uB429\uB2C8\uB2E4.',
        flowLbl: '\uC0B0\uC815 \uD750\uB984',
        step: '{n}\uB2E8\uACC4 \uC911 {i}\uB2E8\uACC4',
        steps: '\uCD1D {n}\uB2E8\uACC4',
        f1: '\uC2DC\uAC04\uBCC4 ORBS/USD \uAC00\uACA9, \uD654\uC694\uC77C\uBD80\uD130 \uD654\uC694\uC77C\uAE4C\uC9C0(UTC), \uAD00\uCE21 \uAC04\uACA9 2\uC2DC\uAC04 \uC774\uB0B4',
        f2: '\uC2DC\uAC04\uAC00\uC911\uD3C9\uADE0\uAC00\uACA9 (P)',
        f3: 'ORBS \uC218\uB7C9 = \uC8FC\uAC04 USD \uAE30\uC900 \uAE08\uC561 \xF7 P',
        f4: 'ORBS\uB97C \uC18C\uAC01 \uC8FC\uC18C\uB85C \uC804\uC1A1, \uC774\uB354\uB9AC\uC6C0\uC5D0 \uAE30\uB85D',
        methSrc: '\uC0B0\uC815 \uBC29\uC2DD\uC740 OIP-10\uC744 \uB530\uB985\uB2C8\uB2E4.',
        ctlH: '\uC8FC\uC694 \uC8FC\uC18C',
        dtCtl: 'Orbs \uC18C\uAC01 \uCEE8\uD2B8\uB864\uB7EC',
        dtToken: 'ORBS \uD1A0\uD070',
        dtBurn: '\uC18C\uAC01 \uC8FC\uC18C',
        copy: '\uBCF5\uC0AC',
        copied: '\uBCF5\uC0AC\uB428',
        resH: '\uCC38\uACE0 \uC790\uB8CC',
        r1: 'OIP-10 \uC81C\uC548\uC11C',
        r2: 'Snapshot \uD22C\uD45C \uACB0\uACFC',
        r3: 'Orbs \uC18C\uAC01 \uCEE8\uD2B8\uB864\uB7EC (Etherscan)',
        r4: 'ORBS \uD1A0\uD070 (Etherscan)',
        r5: '\uC18C\uAC01 \uC8FC\uC18C (Etherscan)',
        r6: '\uC8FC\uAC04 \uAC00\uACA9 \uC18C\uC2A4 \uC751\uB2F5 \uB370\uC774\uD130',
        foot: '\uC77D\uAE30 \uC804\uC6A9. \uB370\uC774\uD130 \uCD9C\uCC98: Ethereum \uBA54\uC778\uB137, CoinGecko.',
        nfPool:
          '\uC544\uC9C1 \uC785\uAE08 \uC804\uC785\uB2C8\uB2E4. 507,540,603 ORBS\uAC00 Orbs \uC18C\uAC01 \uCEE8\uD2B8\uB864\uB7EC\uB85C \uC804\uC1A1\uB418\uBA74 \uC18C\uAC01\uC774 \uC2DC\uC791\uB429\uB2C8\uB2E4.',
        nfCount:
          '\uC544\uC9C1 \uC785\uAE08 \uC804\uC785\uB2C8\uB2E4. \uD504\uB85C\uADF8\uB7A8 \uBB3C\uB7C9\uC774 \uC785\uAE08\uB418\uBA74 \uC8FC\uAC04 \uC18C\uAC01\uC774 \uC2DC\uC791\uB429\uB2C8\uB2E4.',
        nfBurned:
          '\uC544\uC9C1 \uC785\uAE08 \uC804\uC785\uB2C8\uB2E4. \uD604\uC7AC\uAE4C\uC9C0 OIP-10\uC5D0 \uB530\uB77C \uC18C\uAC01\uB41C \uBB3C\uB7C9\uC740 \uC5C6\uC2B5\uB2C8\uB2E4.',
        viewTx: '\uD2B8\uB79C\uC7AD\uC158 \uBCF4\uAE30',
        viewExec: '\uC2E4\uD589 \uB0B4\uC5ED \uBCF4\uAE30',
        noneYet: '\uC544\uC9C1 \uC5C6\uC74C',
        firstNf:
          '\uC544\uC9C1 \uC785\uAE08 \uC804\uC785\uB2C8\uB2E4. \uCCAB \uC8FC\uAC04 \uC18C\uAC01\uC774 \uC774\uACF3\uC5D0 \uD45C\uC2DC\uB429\uB2C8\uB2E4.',
        first: '\uCCAB \uC8FC\uAC04 \uC18C\uAC01\uC774 \uC774\uACF3\uC5D0 \uD45C\uC2DC\uB429\uB2C8\uB2E4',
        noBurns:
          '\uC544\uC9C1 \uC18C\uAC01 \uB0B4\uC5ED\uC774 \uC5C6\uC2B5\uB2C8\uB2E4. \uCCAB \uC8FC\uAC04 \uC18C\uAC01\uC774 \uC2E4\uD589\uB418\uBA74 \uC774\uACF3\uC5D0 \uD45C\uC2DC\uB429\uB2C8\uB2E4.',
        blockPre: 'Ethereum \uBE14\uB85D ',
        blockPost: ' \uAE30\uC900 \uB370\uC774\uD130',
        week: '{s} ~ {e} \xB7 \uD654\uC694\uC77C 00:00 UTC \uAE30\uC900',
        hours: '{h}\uC2DC\uAC04',
        notYet: '\uC0B0\uCD9C \uB300\uAE30 \uC911',
        waitFinal: '\uB9C8\uC9C0\uB9C9 \uC2DC\uAC04\uBCC4 \uAC00\uACA9 \uB300\uAE30 \uC911',
        justClosed:
          '\uAC00\uACA9 \uC0B0\uC815 \uC8FC\uAC04\uC774 \uBC29\uAE08 \uB9C8\uAC10\uB418\uC5C8\uC2B5\uB2C8\uB2E4. \uB9C8\uC9C0\uB9C9 \uC2DC\uAC04\uBCC4 \uAC00\uACA9\uC740 \uBCF4\uD1B5 1\uC2DC\uAC04 \uC774\uB0B4\uC5D0 \uBC18\uC601\uB429\uB2C8\uB2E4.',
        na: '\uC0B0\uCD9C \uBD88\uAC00',
        incomplete: '\uBBF8\uD1B5\uACFC',
        failCov:
          '\uC774\uBC88 \uC8FC \uAC00\uACA9 \uAD00\uCE21 \uB370\uC774\uD130\uAC00 \uCDA9\uC871 \uC694\uAC74\uC744 \uB9CC\uC871\uD558\uC9C0 \uBABB\uD588\uC2B5\uB2C8\uB2E4.',
        complete: '\uD1B5\uACFC',
        srcDyn: '\uCD9C\uCC98: CoinGecko ORBS/USD \uC2DC\uAC04\uBCC4 \uAD00\uCE21 \uB370\uC774\uD130{x}.',
        stale:
          ' (\uC0C8\uB85C\uACE0\uCE68\uC5D0 \uC2E4\uD328\uD558\uC5EC \uB9C8\uC9C0\uB9C9\uC73C\uB85C \uBD88\uB7EC\uC628 \uC751\uB2F5\uC744 \uD45C\uC2DC \uC911)',
        unavail: '\uC870\uD68C \uBD88\uAC00',
        histErr:
          '\uD604\uC7AC \uC18C\uAC01 \uB0B4\uC5ED\uC744 \uBD88\uB7EC\uC62C \uC218 \uC5C6\uC2B5\uB2C8\uB2E4. \uC0C8\uB85C\uACE0\uCE68 \uD6C4 \uB2E4\uC2DC \uC2DC\uB3C4\uD574 \uC8FC\uC138\uC694.',
        priceErr:
          '\uD604\uC7AC \uAC00\uACA9 \uC18C\uC2A4\uC5D0 \uC5F0\uACB0\uD560 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4. \uC7A0\uC2DC \uD6C4 \uC0C8\uB85C\uACE0\uCE68\uD574 \uC8FC\uC138\uC694.',
        days: '\uD654,\uC218,\uBAA9,\uAE08,\uD1A0,\uC77C,\uC6D4',
      },
      ja: {
        title: 'ORBS \u30D0\u30FC\u30F3\u30C8\u30E9\u30C3\u30AB\u30FC',
        desc: 'OIP-10\u306B\u57FA\u3065\u304F\u9031\u6B21ORBS\u30D0\u30FC\u30F3\u306E\u516C\u958B\u8A18\u9332\u3067\u3059\u3002',
        skip: '\u30D0\u30FC\u30F3\u5C65\u6B74\u3078\u30B9\u30AD\u30C3\u30D7',
        tag: '\u30D0\u30FC\u30F3\u30C8\u30E9\u30C3\u30AB\u30FC',
        net: '\u30E1\u30A4\u30F3\u30CD\u30C3\u30C8',
        langLabel: '\u8A00\u8A9E',
        themeDark: '\u30C0\u30FC\u30AF\u30E2\u30FC\u30C9\u306B\u5207\u308A\u66FF\u3048',
        themeLight: '\u30E9\u30A4\u30C8\u30E2\u30FC\u30C9\u306B\u5207\u308A\u66FF\u3048',
        burnedLbl: 'OIP-10\u306B\u3088\u308B\u30D0\u30FC\u30F3\u91CF',
        burnedHint:
          'Orbs\u30D0\u30FC\u30F3\u30B3\u30F3\u30C8\u30ED\u30FC\u30E9\u30FC\u304B\u3089\u30D0\u30FC\u30F3\u30A2\u30C9\u30EC\u30B9\u3078\u306EORBS\u9001\u4ED8\u91CF',
        prog: '\u30D7\u30ED\u30B0\u30E9\u30E0\u7DCF\u91CF 507,540,603 ORBS\u306E\u3046\u3061',
        progDyn: '\u30D7\u30ED\u30B0\u30E9\u30E0\u7DCF\u91CF 507,540,603 ORBS\u306E\u3046\u3061 {pct}%',
        poolLbl: '\u30D0\u30FC\u30F3\u30D7\u30FC\u30EB\u6B8B\u9AD8',
        poolHint:
          'Orbs\u30D0\u30FC\u30F3\u30B3\u30F3\u30C8\u30ED\u30FC\u30E9\u30FC\u304C\u4FDD\u6709\u3059\u308B\u3001\u30D0\u30FC\u30F3\u5F85\u3061\u306EORBS',
        latestLbl: '\u76F4\u8FD1\u306E\u30D0\u30FC\u30F3',
        latestHint: '\u6700\u65B0\u306E\u9031\u6B21\u30D0\u30FC\u30F3',
        countLbl: '\u30D0\u30FC\u30F3\u5B9F\u884C\u56DE\u6570',
        countHint: '\u30D7\u30ED\u30B0\u30E9\u30E0\u958B\u59CB\u4EE5\u964D\u306E\u9031\u6B21\u30D0\u30C3\u30C1\u6570',
        histH: '\u30D0\u30FC\u30F3\u5C65\u6B74',
        reading: 'Ethereum\u3092\u8AAD\u307F\u8FBC\u307F\u4E2D\u2026',
        thExec: '\u5B9F\u884C\u65E5\u6642 (UTC)',
        thBurned: '\u30D0\u30FC\u30F3\u3055\u308C\u305FORBS',
        thBlock: '\u30D6\u30ED\u30C3\u30AF',
        thEvidence: '\u8A3C\u8DE1',
        loadingHist: '\u30D0\u30FC\u30F3\u5C65\u6B74\u3092\u8AAD\u307F\u8FBC\u307F\u4E2D\u2026',
        histFine:
          '\u5404\u884C\u306FEthereum\u304B\u3089\u76F4\u63A5\u8AAD\u307F\u53D6\u3063\u305F\u3082\u306E\u3067\u3001\u30D0\u30FC\u30F3\u30B3\u30F3\u30C8\u30ED\u30FC\u30E9\u30FC\u304B\u3089\u30D0\u30FC\u30F3\u30A2\u30C9\u30EC\u30B9\u3078\u306EORBS\u9001\u4ED8\u30921\u4EF6\u305A\u3064\u793A\u3057\u3066\u3044\u307E\u3059\u3002',
        pricingH: '\u76F4\u8FD1\u306E\u78BA\u5B9A\u6E08\u307F\u4FA1\u683C\u7B97\u5B9A\u9031',
        twapK: 'ORBS/USD \u6642\u9593\u52A0\u91CD\u5E73\u5747\u4FA1\u683C (TWAP)',
        obsK: '\u9031\u5185\u306E\u4FA1\u683C\u89B3\u6E2C\u6570',
        gapK: '\u89B3\u6E2C\u9593\u306E\u6700\u5927\u9593\u9694',
        covK: '\u30AB\u30D0\u30EC\u30C3\u30B8\u30C1\u30A7\u30C3\u30AF',
        srcFine:
          '\u51FA\u5178\uFF1ACoinGecko ORBS/USD \u306E1\u6642\u9593\u3054\u3068\u306E\u89B3\u6E2C\u30C7\u30FC\u30BF\u3002',
        chartAria:
          '\u4FA1\u683C\u7B97\u5B9A\u9031\u306B\u304A\u3051\u308BORBS/USD\u306E1\u6642\u9593\u3054\u3068\u306E\u4FA1\u683C\u3068\u6642\u9593\u52A0\u91CD\u5E73\u5747\u4FA1\u683C',
        legHourly: '1\u6642\u9593\u3054\u3068\u306E\u4FA1\u683C',
        legAvg: '\u6642\u9593\u52A0\u91CD\u5E73\u5747\u4FA1\u683C',
        howH: '\u4ED5\u7D44\u307F',
        s1h: '\u6295\u7968',
        s1p: 'OIP-10\u306F2026\u5E7411\u670818\u65E5\u306B\u7DE0\u3081\u5207\u3089\u308C\u305FSnapshot\u6295\u7968\u3067\u53EF\u6C7A\u3055\u308C\u307E\u3057\u305F\u3002',
        s2h: '\u7DCF\u91CF',
        s2p: '\u5408\u8A08507,540,603 ORBS\u304C\u9031\u6B21\u30D0\u30C3\u30C1\u306B\u5206\u3051\u3066\u30D0\u30FC\u30F3\u3055\u308C\u307E\u3059\u3002',
        s3h: '\u539F\u8CC7',
        s3p: '\u5BFE\u8C61\u306EORBS\u306FOrbs\u9577\u671F\u30EA\u30B6\u30FC\u30D6\u30D7\u30FC\u30EB\u304B\u3089\u62E0\u51FA\u3055\u308C\u3001Orbs\u30D0\u30FC\u30F3\u30B3\u30F3\u30C8\u30ED\u30FC\u30E9\u30FC\u304C\u4FDD\u6709\u3057\u307E\u3059\u3002',
        s4h: '\u30D0\u30FC\u30F3',
        s4p: '\u6BCE\u9031ORBS\u304C\u30C7\u30C3\u30C9\u30A2\u30C9\u30EC\u30B9\u3078\u9001\u3089\u308C\u3001\u305D\u306E\u30D0\u30FC\u30F3\u306FEthereum\u4E0A\u306B\u8A18\u9332\u3055\u308C\u307E\u3059\u3002',
        methH: '\u9031\u6B21\u30D0\u30FC\u30F3\u91CF\u306E\u7B97\u51FA\u65B9\u6CD5',
        m1b: '\u9031\u306E\u4FA1\u683C\u3092\u7B97\u5B9A\u3002',
        m1a: '\u706B\u66DC\u65E5\u304B\u3089\u7FCC\u706B\u66DC\u65E5\u307E\u3067(UTC)\u306E\u5404\u9031\u306B\u3064\u3044\u3066\u3001',
        m1c: '\u306E1\u6642\u9593\u3054\u3068\u306EORBS/USD\u4FA1\u683C\u3092\u4F7F\u7528\u3057\u307E\u3059\u3002\u89B3\u6E2C\u9593\u9694\u306F2\u6642\u9593\u4EE5\u5185\u3068\u3057\u307E\u3059\u3002',
        m2b: '\u5E73\u5747\u3092\u7B97\u51FA\u3002',
        m2: '1\u6642\u9593\u3054\u3068\u306E\u4FA1\u683C\u304B\u3089\u3001\u305D\u306E\u9031\u306E\u6642\u9593\u52A0\u91CD\u5E73\u5747\u4FA1\u683C(TWAP)\u30921\u3064\u7B97\u51FA\u3057\u307E\u3059\u3002',
        m3b: '\u6570\u91CF\u3092\u6C7A\u5B9A\u3002',
        m3: '\u30D0\u30FC\u30F3\u3055\u308C\u308BORBS\u6570\u91CF = \u9031\u6B21USD\u57FA\u6E96\u984D \xF7 \u5E73\u5747\u4FA1\u683C\u3002\u4FA1\u683C\u304C\u4F4E\u3044\u307B\u3069ORBS\u306F\u591A\u304F\u3001\u4FA1\u683C\u304C\u9AD8\u3044\u307B\u3069ORBS\u306F\u5C11\u306A\u304F\u306A\u308A\u307E\u3059\u3002',
        m4b: '\u30D0\u30FC\u30F3\u3092\u5B9F\u884C\u3002',
        m4a: '',
        m4l: 'Orbs\u30D0\u30FC\u30F3\u30B3\u30F3\u30C8\u30ED\u30FC\u30E9\u30FC',
        m4c: '\u304CORBS\u3092\u30C7\u30C3\u30C9\u30A2\u30C9\u30EC\u30B9\u3078\u9001\u308A\u307E\u3059\u3002\u5404\u30D0\u30FC\u30F3\u306F\u4E0A\u8A18\u306E\u5C65\u6B74\u306B\u8868\u793A\u3055\u308C\u307E\u3059\u3002',
        flowLbl: '\u7B97\u51FA\u30D5\u30ED\u30FC',
        step: '\u30B9\u30C6\u30C3\u30D7 {i}/{n}',
        steps: '\u5168{n}\u30B9\u30C6\u30C3\u30D7',
        f1: '1\u6642\u9593\u3054\u3068\u306EORBS/USD\u4FA1\u683C\u3001\u706B\u66DC\u65E5\u304B\u3089\u706B\u66DC\u65E5\u307E\u3067(UTC)\u3001\u89B3\u6E2C\u9593\u96942\u6642\u9593\u4EE5\u5185',
        f2: '\u6642\u9593\u52A0\u91CD\u5E73\u5747\u4FA1\u683C (P)',
        f3: 'ORBS\u6570\u91CF = \u9031\u6B21USD\u57FA\u6E96\u984D \xF7 P',
        f4: 'ORBS\u3092\u30C7\u30C3\u30C9\u30A2\u30C9\u30EC\u30B9\u3078\u9001\u4ED8\u3057\u3001Ethereum\u306B\u8A18\u9332',
        methSrc: '\u7B97\u51FA\u65B9\u6CD5\u306FOIP-10\u306B\u6E96\u62E0\u3057\u3066\u3044\u307E\u3059\u3002',
        ctlH: '\u4E3B\u8981\u30A2\u30C9\u30EC\u30B9',
        dtCtl: 'Orbs\u30D0\u30FC\u30F3\u30B3\u30F3\u30C8\u30ED\u30FC\u30E9\u30FC',
        dtToken: 'ORBS\u30C8\u30FC\u30AF\u30F3',
        dtBurn: '\u30D0\u30FC\u30F3\u30A2\u30C9\u30EC\u30B9',
        copy: '\u30B3\u30D4\u30FC',
        copied: '\u30B3\u30D4\u30FC\u6E08\u307F',
        resH: '\u95A2\u9023\u30EA\u30F3\u30AF',
        r1: 'OIP-10 \u63D0\u6848',
        r2: 'Snapshot\u6295\u7968\u7D50\u679C',
        r3: 'Orbs\u30D0\u30FC\u30F3\u30B3\u30F3\u30C8\u30ED\u30FC\u30E9\u30FC (Etherscan)',
        r4: 'ORBS\u30C8\u30FC\u30AF\u30F3 (Etherscan)',
        r5: '\u30D0\u30FC\u30F3\u30A2\u30C9\u30EC\u30B9 (Etherscan)',
        r6: '\u9031\u6B21\u4FA1\u683C\u30BD\u30FC\u30B9\u306E\u30EC\u30B9\u30DD\u30F3\u30B9',
        foot: '\u8AAD\u307F\u53D6\u308A\u5C02\u7528\u3002\u30C7\u30FC\u30BF\u51FA\u5178\uFF1AEthereum\u30E1\u30A4\u30F3\u30CD\u30C3\u30C8\u3001CoinGecko\u3002',
        nfPool:
          '\u307E\u3060\u5165\u91D1\u3055\u308C\u3066\u3044\u307E\u305B\u3093\u3002507,540,603 ORBS\u304COrbs\u30D0\u30FC\u30F3\u30B3\u30F3\u30C8\u30ED\u30FC\u30E9\u30FC\u306B\u9001\u3089\u308C\u308B\u3068\u30D0\u30FC\u30F3\u304C\u59CB\u307E\u308A\u307E\u3059\u3002',
        nfCount:
          '\u307E\u3060\u5165\u91D1\u3055\u308C\u3066\u3044\u307E\u305B\u3093\u3002\u30D7\u30ED\u30B0\u30E9\u30E0\u3078\u306E\u5165\u91D1\u5F8C\u3001\u9031\u6B21\u30D0\u30C3\u30C1\u304C\u59CB\u307E\u308A\u307E\u3059\u3002',
        nfBurned:
          '\u307E\u3060\u5165\u91D1\u3055\u308C\u3066\u3044\u307E\u305B\u3093\u3002\u73FE\u6642\u70B9\u3067OIP-10\u306B\u57FA\u3065\u304F\u30D0\u30FC\u30F3\u306F\u3042\u308A\u307E\u305B\u3093\u3002',
        viewTx: '\u30C8\u30E9\u30F3\u30B6\u30AF\u30B7\u30E7\u30F3\u3092\u898B\u308B',
        viewExec: '\u5B9F\u884C\u5185\u5BB9\u3092\u898B\u308B',
        noneYet: '\u307E\u3060\u3042\u308A\u307E\u305B\u3093',
        firstNf:
          '\u307E\u3060\u5165\u91D1\u3055\u308C\u3066\u3044\u307E\u305B\u3093\u3002\u6700\u521D\u306E\u9031\u6B21\u30D0\u30FC\u30F3\u304C\u3053\u3053\u306B\u8868\u793A\u3055\u308C\u307E\u3059\u3002',
        first:
          '\u6700\u521D\u306E\u9031\u6B21\u30D0\u30FC\u30F3\u304C\u3053\u3053\u306B\u8868\u793A\u3055\u308C\u307E\u3059',
        noBurns:
          '\u307E\u3060\u30D0\u30FC\u30F3\u306F\u3042\u308A\u307E\u305B\u3093\u3002\u6700\u521D\u306E\u9031\u6B21\u30D0\u30FC\u30F3\u304C\u5B9F\u884C\u3055\u308C\u308B\u3068\u3001\u3053\u3053\u306B\u8868\u793A\u3055\u308C\u307E\u3059\u3002',
        blockPre: 'Ethereum \u30D6\u30ED\u30C3\u30AF ',
        blockPost: ' \u6642\u70B9\u306E\u30C7\u30FC\u30BF',
        week: '{s} \u301C {e} \xB7 \u706B\u66DC\u65E5 00:00 UTC \u8D77\u70B9',
        hours: '{h}\u6642\u9593',
        notYet: '\u7B97\u51FA\u5F85\u3061',
        waitFinal:
          '\u6700\u7D42\u306E1\u6642\u9593\u3054\u3068\u306E\u4FA1\u683C\u3092\u5F85\u3063\u3066\u3044\u307E\u3059',
        justClosed:
          '\u4FA1\u683C\u7B97\u5B9A\u9031\u304C\u7DE0\u3081\u5207\u3089\u308C\u305F\u3070\u304B\u308A\u3067\u3059\u3002\u6700\u7D42\u306E1\u6642\u9593\u3054\u3068\u306E\u4FA1\u683C\u306F\u901A\u5E381\u6642\u9593\u307B\u3069\u3067\u53CD\u6620\u3055\u308C\u307E\u3059\u3002',
        na: '\u7B97\u51FA\u4E0D\u53EF',
        incomplete: '\u4E0D\u8DB3',
        failCov:
          '\u4ECA\u9031\u306E\u4FA1\u683C\u89B3\u6E2C\u30C7\u30FC\u30BF\u306F\u30AB\u30D0\u30EC\u30C3\u30B8\u30C1\u30A7\u30C3\u30AF\u3092\u901A\u904E\u3057\u3066\u3044\u307E\u305B\u3093\u3002',
        complete: '\u5145\u8DB3',
        srcDyn:
          '\u51FA\u5178\uFF1ACoinGecko ORBS/USD \u306E1\u6642\u9593\u3054\u3068\u306E\u89B3\u6E2C\u30C7\u30FC\u30BF{x}\u3002',
        stale:
          '\uFF08\u66F4\u65B0\u306B\u5931\u6557\u3057\u305F\u305F\u3081\u3001\u6700\u5F8C\u306B\u53D6\u5F97\u3057\u305F\u30EC\u30B9\u30DD\u30F3\u30B9\u3092\u8868\u793A\u4E2D\uFF09',
        unavail: '\u53D6\u5F97\u4E0D\u53EF',
        histErr:
          '\u73FE\u5728\u30D0\u30FC\u30F3\u5C65\u6B74\u3092\u8AAD\u307F\u8FBC\u3081\u307E\u305B\u3093\u3002\u518D\u8AAD\u307F\u8FBC\u307F\u3057\u3066\u3082\u3046\u4E00\u5EA6\u304A\u8A66\u3057\u304F\u3060\u3055\u3044\u3002',
        priceErr:
          '\u73FE\u5728\u4FA1\u683C\u30BD\u30FC\u30B9\u306B\u63A5\u7D9A\u3067\u304D\u307E\u305B\u3093\u3002\u3057\u3070\u3089\u304F\u3057\u3066\u304B\u3089\u518D\u8AAD\u307F\u8FBC\u307F\u3057\u3066\u304F\u3060\u3055\u3044\u3002',
        days: '\u706B,\u6C34,\u6728,\u91D1,\u571F,\u65E5,\u6708',
      },
    }
    D.en.blockPre = 'Data read at block '
    D.ko.blockPre = '\uBE14\uB85D '
    D.ja.blockPre = '\u30D6\u30ED\u30C3\u30AF '
    var KEY = 'oip10-lang',
      cur = 'en',
      subs = [],
      ROOT = BT
    function norm(v) {
      v = String(v || '')
        .toLowerCase()
        .slice(0, 2)
      return D[v] ? v : null
    }
    function pick() {
      return norm(document.documentElement.getAttribute('lang')) || 'en'
    }
    function t(k, p) {
      var s = D[cur][k]
      if (s == null) s = D.en[k]
      if (s == null) return k
      return p
        ? s.replace(/\{(\w+)\}/g, function (m, n) {
            return p[n] != null ? String(p[n]) : m
          })
        : s
    }
    function z(n) {
      return n < 10 ? '0' + n : String(n)
    }
    function date(ms) {
      var d = new Date(ms)
      if (cur === 'ko')
        return (
          d.getUTCFullYear() +
          '\uB144 ' +
          (d.getUTCMonth() + 1) +
          '\uC6D4 ' +
          d.getUTCDate() +
          '\uC77C ' +
          z(d.getUTCHours()) +
          ':' +
          z(d.getUTCMinutes()) +
          ' UTC'
        )
      if (cur === 'ja')
        return (
          d.getUTCFullYear() +
          '\u5E74' +
          (d.getUTCMonth() + 1) +
          '\u6708' +
          d.getUTCDate() +
          '\u65E5 ' +
          z(d.getUTCHours()) +
          ':' +
          z(d.getUTCMinutes()) +
          ' UTC'
        )
      return (
        d
          .toLocaleString('en-GB', {
            timeZone: 'UTC',
            day: 'numeric',
            month: 'short',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
            hour12: false,
          })
          .replace(' at', ',') + ' UTC'
      )
    }
    function meta(sel2, v) {}
    var MQ = window.matchMedia ? matchMedia('(max-width:760px)') : null
    function labels() {
      var sel2 = R.getElementById('lang')
      if (!sel2) return
      var sh = MQ && MQ.matches
      for (var i = 0; i < sel2.options.length; i++) {
        var o = sel2.options[i]
        o.textContent = o.getAttribute(sh ? 'data-s' : 'data-l')
      }
      sel2.value = cur
    }
    function apply() {
      ROOT.setAttribute('lang', cur)
      meta('meta[name="description"]', t('desc'))
      meta('meta[property="og:title"]', t('title'))
      meta('meta[property="og:description"]', t('desc'))
      meta('meta[name="twitter:title"]', t('title'))
      meta('meta[name="twitter:description"]', t('desc'))
      var a = R.querySelectorAll('[data-i18n]')
      for (var i = 0; i < a.length; i++) a[i].textContent = t(a[i].getAttribute('data-i18n'))
      a = R.querySelectorAll('[data-i18n-aria]')
      for (i = 0; i < a.length; i++) a[i].setAttribute('aria-label', t(a[i].getAttribute('data-i18n-aria')))
      labels()
    }
    function set(l, save) {
      l = norm(l) || 'en'
      var ch = l !== cur
      cur = l
      if (save) {
        try {
          var u = new URL(location.href)
          if (u.searchParams.has('lang')) {
            u.searchParams.set('lang', l)
            history.replaceState(history.state, '', u.toString())
          }
        } catch (e) {}
      }
      apply()
      if (ch)
        subs.forEach(function (f) {
          try {
            f(l)
          } catch (e) {
            console.warn('i18n', e)
          }
        })
    }
    window.OIP10I18N = {
      t,
      date,
      lang: function () {
        return cur
      },
      set,
      on: function (f) {
        subs.push(f)
      },
    }
    cur = pick()
    apply()
    var sel = R.getElementById('lang')
    if (sel)
      sel.addEventListener('change', function () {
        set(sel.value, true)
      })
    if (MQ) {
      if (MQ.addEventListener) MQ.addEventListener('change', labels, untilLeft)
      else if (MQ.addListener) MQ.addListener(labels)
    }
  })()

  /* 3. The app (reference assets/burn/app.js). */
  ;(function () {
    'use strict'
    var BURN_TRACKER_RPC_URL = '/api/oip10-burn/rpc/'
    var RPC = BURN_TRACKER_RPC_URL,
      MS = '0x189a5caf060b94961f0d4f3e56ad0d678ebb6c12',
      TK = '0xff56cc6b1e6ded347aa0b7676c85ab0b3d08b0fa',
      DEAD = '0x000000000000000000000000000000000000dEaD'
    var DEPLOY = 26470738,
      CHUNK = 7200,
      TOTAL = 507540603n,
      DAY = 864e5,
      WEEK = 7 * DAY,
      MAXGAP = 2 * 36e5,
      CONC = 4,
      RETRIES = 3,
      RPCMS = 15e3,
      CGMS = 2e4,
      LAG = 3 * 36e5
    var HASH = /^0x[0-9a-fA-F]{64}$/,
      HEX = /^0x[0-9a-fA-F]{1,64}$/,
      WORD = /^0x[0-9a-fA-F]{64}$/
    function hex(v, re) {
      if (typeof v !== 'string' || !(re || HEX).test(v)) throw new Error('bad RPC value')
      return v
    }
    function sleep(ms) {
      return new Promise(function (r) {
        setTimeout(r, ms)
      })
    }
    async function retry(fn) {
      for (var a = 0; ; a++) {
        try {
          return await fn()
        } catch (e) {
          if (a >= RETRIES) throw e
          await sleep(400 * Math.pow(2, a))
        }
      }
    }
    async function limit(tasks, n) {
      var out = new Array(tasks.length),
        i = 0
      async function worker() {
        while (i < tasks.length) {
          var k = i++
          out[k] = await retry(tasks[k])
        }
      }
      var ws = []
      for (var w = 0; w < Math.min(n, tasks.length); w++) ws.push(worker())
      await Promise.all(ws)
      return out
    }
    var TOPIC = '0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef'
    function $(i) {
      return R.getElementById(i)
    }
    var I18N = window.OIP10I18N || {
      t: function (k, p) {
        return k
      },
      on: function () {},
      lang: function () {
        return 'en'
      },
      date: function (ms) {
        return new Date(ms).toISOString().slice(0, 16).replace('T', ' ') + ' UTC'
      },
    }
    function t(k, p) {
      return I18N.t(k, p)
    }
    var SLOTS = {}
    function slot(n, fn) {
      SLOTS[n] = fn
      fn()
    }
    I18N.on(function () {
      Object.keys(SLOTS).forEach(function (n) {
        SLOTS[n]()
      })
    })
    function pad(a) {
      return '0x' + '0'.repeat(24) + a.slice(2).toLowerCase()
    }
    var rid = 0
    function rpc(m, p) {
      var ctl = new AbortController(),
        t2 = setTimeout(function () {
          ctl.abort()
        }, RPCMS)
      return fetch(RPC, {
        method: 'POST',
        credentials: 'omit',
        signal: ctl.signal,
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ jsonrpc: '2.0', id: ++rid, method: m, params: p }),
      })
        .then(function (r) {
          if (!r.ok) throw new Error('RPC ' + r.status)
          return r.json()
        })
        .then(function (j) {
          if (!j || typeof j !== 'object') throw new Error('bad RPC reply')
          if (j.error) throw new Error(j.error.message)
          return j.result
        })
        .finally(function () {
          clearTimeout(t2)
        })
    }
    function call(to, data, tag) {
      return rpc('eth_call', [{ to, data }, tag])
    }
    function fmt(wei) {
      var w = BigInt(wei),
        i = w / 10n ** 18n,
        f = ((w % 10n ** 18n) * 100n) / 10n ** 18n
      var s = i.toLocaleString('en-US')
      return f > 0n ? s + '.' + String(f).padStart(2, '0') : s
    }
    function short(a) {
      return a.slice(0, 6) + '\u2026' + a.slice(-4)
    }
    function d10(ms) {
      return new Date(ms).toISOString().slice(0, 10)
    }
    var ARR =
      '<svg class="ext" viewBox="0 0 12 12" aria-hidden="true"><path d="M3.5 2.5h6v6M9.5 2.5 2.5 9.5" fill="none" stroke="currentColor" stroke-width="1.3"/></svg>'
    function link(h, t2) {
      var a = document.createElement('a')
      a.className = 'xl'
      a.href = h
      a.target = '_blank'
      a.rel = 'noopener noreferrer'
      a.textContent = t2
      a.insertAdjacentHTML('beforeend', ARR)
      return a
    }
    function emptyRow(msg) {
      var r = $('rows'),
        tr = document.createElement('tr'),
        c = document.createElement('td')
      c.colSpan = 4
      c.className = 'empty'
      c.textContent = msg
      tr.appendChild(c)
      r.textContent = ''
      r.appendChild(tr)
    }
    function td(lbl, cls) {
      var c = document.createElement('td')
      c.setAttribute('data-l', lbl)
      if (cls) c.className = cls
      return c
    }
    function orbs(wei) {
      return Number(BigInt(wei) / 10n ** 16n) / 100
    }
    function cfmt(n) {
      return new Intl.NumberFormat(I18N.lang(), {
        notation: 'compact',
        minimumSignificantDigits: n >= 1e3 ? 4 : 1,
        maximumSignificantDigits: 4,
      }).format(n)
    }
    function fmtc(wei) {
      return cfmt(orbs(wei))
    }
    var SHOWN = {},
      ANIM = {}
    function reduced() {
      return !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches)
    }
    function big(id, wei) {
      var el = $(id),
        to = orbs(wei),
        from = SHOWN[id],
        run = (ANIM[id] = (ANIM[id] || 0) + 1)
      SHOWN[id] = to
      if (from === void 0 || from === to || reduced() || document.hidden) {
        el.textContent = cfmt(to)
        return
      }
      var t0 = performance.now()
      ;(function step(now) {
        if (ANIM[id] !== run) return
        var k = Math.min(1, (now - t0) / 900),
          e = 1 - Math.pow(1 - k, 3)
        el.textContent = cfmt(from + (to - from) * e)
        if (k < 1) requestAnimationFrame(step)
      })(t0)
    }
    function untip(id) {
      var n = $(id),
        b = $(id + 'x')
      if (b) b.hidden = true
      n.removeAttribute('tabindex')
      n.removeAttribute('aria-describedby')
      n.parentNode.classList.remove('open')
    }
    function exact(id, wei) {
      var n = $(id),
        b = $(id + 'x'),
        x = fmt(wei)
      b.textContent = x + ' ORBS'
      if (fmtc(wei) === x) {
        untip(id)
        return
      }
      b.hidden = false
      n.tabIndex = 0
      n.setAttribute('aria-describedby', id + 'x')
    }
    R.addEventListener('click', function (e) {
      var n = e.target.closest && e.target.closest('.num[tabindex]'),
        v = n && n.parentNode
      R.querySelectorAll('.val.open').forEach(function (o) {
        if (o !== v) o.classList.remove('open')
      })
      if (v) {
        v.classList.remove('esc')
        v.classList.toggle('open')
      }
    })
    R.addEventListener('keydown', function (e) {
      if (e.key === 'Escape')
        R.querySelectorAll('.val').forEach(function (v) {
          v.classList.remove('open')
          v.classList.add('esc')
        })
    })
    R.addEventListener('focusin', function (e) {
      var v = e.target.closest && e.target.closest('.val')
      if (v) v.classList.remove('esc')
    })
    R.addEventListener('mouseover', function (e) {
      var v = e.target.closest && e.target.closest('.val')
      if (v && !v.contains(e.relatedTarget)) v.classList.remove('esc')
    })
    var ST = { head: 0, bal: '0x0', logs: [], ts: {} },
      REORG = 12,
      POLL = 6e4
    function sumOf(logs) {
      var s = 0n
      logs.forEach(function (l) {
        s += l.v
      })
      return s
    }
    async function scan(from, to) {
      var logs = [],
        jobs = []
      for (var f = from; f <= to; f += CHUNK) {
        ;(function (a, b) {
          jobs.push(function () {
            return rpc('eth_getLogs', [
              {
                address: TK,
                fromBlock: '0x' + a.toString(16),
                toBlock: '0x' + b.toString(16),
                topics: [TOPIC, pad(MS), pad(DEAD)],
              },
            ]).then(function (r) {
              if (!Array.isArray(r)) throw new Error('bad logs')
              return r
            })
          })
        })(f, Math.min(to, f + CHUNK - 1))
      }
      ;(await limit(jobs, CONC)).forEach(function (l) {
        logs = logs.concat(l)
      })
      logs.forEach(function (l) {
        if (!l || typeof l !== 'object') throw new Error('bad log')
        hex(l.transactionHash, HASH)
        hex(l.blockNumber)
        hex(l.logIndex)
        hex(l.data, WORD)
      })
      var T0 = TOPIC.toLowerCase(),
        T1 = pad(MS),
        T2 = pad(DEAD),
        TA = TK.toLowerCase()
      return logs.filter(function (l) {
        var t2 = l.topics
        return (
          typeof l.address === 'string' &&
          l.address.toLowerCase() === TA &&
          Array.isArray(t2) &&
          t2.length === 3 &&
          typeof t2[0] === 'string' &&
          t2[0].toLowerCase() === T0 &&
          typeof t2[1] === 'string' &&
          t2[1].toLowerCase() === T1 &&
          typeof t2[2] === 'string' &&
          t2[2].toLowerCase() === T2 &&
          l.removed !== true
        )
      })
    }
    async function read() {
      var head = parseInt(
        await retry(function () {
          return rpc('eth_blockNumber', []).then(function (v) {
            return hex(v)
          })
        }),
        16
      )
      if (ST.head && head <= ST.head) return false
      var tag = '0x' + head.toString(16)
      var bal = await retry(function () {
        return call(TK, '0x70a08231' + pad(MS).slice(2), tag).then(function (v) {
          return hex(v, WORD)
        })
      })
      var from = ST.head ? Math.max(DEPLOY, ST.head - REORG) : DEPLOY
      var logs = ST.logs
        .filter(function (l) {
          return parseInt(l.blockNumber, 16) < from
        })
        .concat(await scan(from, head))
      logs.sort(function (a, b) {
        return (
          parseInt(a.blockNumber, 16) - parseInt(b.blockNumber, 16) ||
          parseInt(a.logIndex, 16) - parseInt(b.logIndex, 16)
        )
      })
      logs.forEach(function (l) {
        l.v = BigInt(l.data)
      })
      var ts = {}
      Object.keys(ST.ts).forEach(function (b) {
        if (parseInt(b, 16) < from) ts[b] = ST.ts[b]
      })
      var bn = Array.from(
        new Set(
          logs.map(function (l) {
            return l.blockNumber
          })
        )
      ).filter(function (b) {
        return !(b in ts)
      })
      await limit(
        bn.map(function (b) {
          return function () {
            return rpc('eth_getBlockByNumber', [b, false]).then(function (x) {
              if (!x) throw new Error('no block')
              ts[b] = parseInt(hex(x.timestamp), 16) * 1e3
            })
          }
        }),
        CONC
      )
      ST = { head, bal, logs, ts }
      return true
    }
    function render() {
      var bal = ST.bal,
        logs = ST.logs,
        ts = ST.ts,
        head = ST.head,
        sum = sumOf(logs)
      delete SLOTS.chainerr
      slot('pool', function () {
        big('pool', bal)
        exact('pool', bal)
      })
      slot('burned', function () {
        big('burned', sum)
        exact('burned', sum)
      })
      $('count').textContent = String(logs.length)
      if (BigInt(bal) === 0n && !logs.length)
        slot('fund', function () {
          $('poolhint').textContent = t('nfPool')
          $('counthint').textContent = t('nfCount')
          $('burnedhint').textContent = t('nfBurned')
        })
      else if (SLOTS.fund) {
        delete SLOTS.fund
        ;['poolhint', 'counthint', 'burnedhint'].forEach(function (i) {
          $(i).textContent = t($(i).getAttribute('data-i18n'))
        })
      }
      var pct = Number((sum * 10000n) / (TOTAL * 10n ** 18n)) / 100
      $('progbar').style.width = Math.min(100, pct) + '%'
      slot('progtxt', function () {
        $('progtxt').textContent = t('progDyn', { pct: pct.toFixed(2) })
      })
      if (logs.length) {
        var L = logs[logs.length - 1]
        slot('latest', function () {
          var n = $('latestv')
          if (!n) {
            var sm = document.createElement('small'),
              b = document.createElement('span')
            n = document.createElement('span')
            n.className = 'num'
            n.id = 'latestv'
            sm.textContent = 'ORBS'
            b.className = 'tipbox'
            b.id = 'latestvx'
            b.setAttribute('role', 'tooltip')
            $('latest').textContent = ''
            $('latest').append(n, ' ', sm, b)
          }
          n.textContent = fmtc(L.v)
          exact('latestv', L.v)
          $('latesthint').textContent = I18N.date(ts[L.blockNumber]) + ' \xB7 '
          $('latesthint').appendChild(link('https://etherscan.io/tx/' + L.transactionHash, t('viewTx')))
        })
      } else {
        var nf = BigInt(bal) === 0n
        slot('latest', function () {
          $('latest').textContent = t('noneYet')
          $('latesthint').textContent = nf ? t('firstNf') : t('first')
        })
      }
      slot('rows', function () {
        var rows = $('rows')
        if (logs.length) {
          var fr = document.createDocumentFragment()
          logs
            .slice()
            .reverse()
            .forEach(function (l) {
              var tr = document.createElement('tr'),
                c = td(t('thExec'))
              c.textContent = I18N.date(ts[l.blockNumber])
              tr.appendChild(c)
              c = td(t('thBurned'))
              c.textContent = fmt(l.v)
              tr.appendChild(c)
              var bnum = parseInt(l.blockNumber, 16)
              c = td(t('thBlock'))
              c.textContent = String(bnum)
              tr.appendChild(c)
              c = td(t('thEvidence'))
              c.appendChild(link('https://etherscan.io/tx/' + l.transactionHash, t('viewExec')))
              tr.appendChild(c)
              fr.appendChild(tr)
            })
          rows.textContent = ''
          rows.appendChild(fr)
        } else emptyRow(t('noBurns'))
      })
      slot('blockinfo', function () {
        var bi = $('blockinfo')
        bi.textContent = t('blockPre')
        bi.appendChild(link('https://etherscan.io/block/' + head, head.toLocaleString('en-US')))
        var post = t('blockPost')
        if (post) bi.appendChild(document.createTextNode(post))
      })
      $('netdot').className = 'dot ok'
    }
    function chainFail() {
      $('netdot').className = 'dot bad'
      slot('rows', function () {
        emptyRow(t('histErr'))
      })
      delete SLOTS.latest
      slot('chainerr', function () {
        ;['burned', 'pool', 'latest', 'count'].forEach(function (i) {
          $(i).textContent = t('unavail')
        })
        untip('pool')
        untip('burned')
      })
    }
    var busy = false,
      lastRead = 0
    async function refresh() {
      if (busy) return
      busy = true
      lastRead = Date.now()
      var first = !ST.head,
        pb = BigInt(ST.bal),
        ps = sumOf(ST.logs)
      try {
        if (await read()) {
          render()
          var bal = BigInt(ST.bal),
            sum = sumOf(ST.logs)
          if (!first && (bal !== pb || sum !== ps))
            $('live').textContent =
              t('poolLbl') + ': ' + fmtc(bal) + ' ORBS. ' + t('burnedLbl') + ': ' + fmtc(sum) + ' ORBS.'
        }
      } catch (e) {
        console.warn('chain', e)
        if (first) chainFail()
        else $('netdot').className = 'dot bad'
      } finally {
        busy = false
      }
    }
    function weekStart(now) {
      var d = new Date(now)
      var m = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) - ((d.getUTCDay() + 5) % 7) * DAY
      return m - WEEK
    }
    function okObs(p) {
      return (
        Array.isArray(p) &&
        p.length === 2 &&
        typeof p[0] === 'number' &&
        isFinite(p[0]) &&
        typeof p[1] === 'number' &&
        isFinite(p[1]) &&
        p[1] > 0
      )
    }
    function okSeries(p) {
      if (!Array.isArray(p) || !p.every(okObs)) return false
      for (var i = 1; i < p.length; i++) if (!(p[i][0] > p[i - 1][0])) return false
      return true
    }
    function twap(prices, s, e) {
      if (!okSeries(prices)) return { ok: false, count: 0, gap: 0 }
      var area = 0,
        cur = s,
        cnt = 0,
        gap = 0,
        used = []
      for (var i = 0; i < prices.length; i++) {
        var u = prices[i],
          d = prices[i + 1]
        if (!d || d[0] <= s || u[0] >= e) continue
        var a = Math.max(s, u[0]),
          b = Math.min(e, d[0]),
          g = d[0] - u[0]
        gap = Math.max(gap, g)
        if (a !== cur || g > MAXGAP) return { ok: false, count: cnt, gap }
        area += u[1] * (b - a)
        cnt++
        cur = b
        used.push(u)
        if (cur === e) {
          used.push(d)
          break
        }
      }
      if (cur !== e) return { ok: false, count: cnt, gap, tail: cnt > 0, cur }
      var avg = area / (e - s)
      if (!isFinite(avg) || !(avg > 0)) return { ok: false, count: cnt, gap }
      return { ok: true, avg, count: cnt, gap, used }
    }
    function chart(r, s, e) {
      var el = $('chart'),
        W = 640,
        H = 240,
        P = 8,
        pts = r.used.filter(function (p) {
          return p[0] >= s && p[0] <= e
        })
      var ys = pts
          .map(function (p) {
            return p[1]
          })
          .concat([r.avg]),
        mn = Math.min.apply(0, ys),
        mx = Math.max.apply(0, ys),
        pad2 = (mx - mn) * 0.12 || mx * 0.01
      mn -= pad2
      mx += pad2
      function X(t2) {
        return P + ((t2 - s) / (e - s)) * (W - 2 * P)
      }
      function Y(v) {
        return H - 22 - ((v - mn) / (mx - mn)) * (H - 40)
      }
      var line = pts
        .map(function (p) {
          return X(p[0]).toFixed(1) + ',' + Y(p[1]).toFixed(1)
        })
        .join(' ')
      var g = ''
      for (var k = 0; k <= 7; k++) {
        var x = X(s + k * DAY)
        g +=
          '<line x1="' +
          x +
          '" x2="' +
          x +
          '" y1="8" y2="' +
          (H - 22) +
          '" stroke="#e2e2e2" class="cg"/>' +
          (k < 7
            ? '<text x="' +
              (x + 4) +
              '" y="' +
              (H - 6) +
              '" font-size="10" fill="#59595a" class="ct">' +
              t('days').split(',')[k] +
              '</text>'
            : '')
      }
      el.innerHTML =
        '<svg viewBox="0 0 ' +
        W +
        ' ' +
        H +
        '" preserveAspectRatio="none">' +
        g +
        '<polyline points="' +
        line +
        '" fill="none" stroke="#3346f2" class="cp" stroke-width="1.6" vector-effect="non-scaling-stroke"/><line x1="' +
        P +
        '" x2="' +
        (W - P) +
        '" y1="' +
        Y(r.avg) +
        '" y2="' +
        Y(r.avg) +
        '" stroke="#da88de" stroke-width="2" stroke-dasharray="6 5" vector-effect="non-scaling-stroke"/></svg>'
    }
    async function pricing() {
      var s = weekStart(Date.now()),
        e = s + WEEK
      var url = '/api/oip10-burn/prices/'
      slot('weeklbl', function () {
        $('weeklbl').textContent = t('week', { s: d10(s), e: d10(e) })
      })
      $('srclink').href = url
      var key = 'orbsburn:cg:' + s,
        cached = null,
        data = null,
        stale = false
      try {
        cached = JSON.parse(sessionStorage.getItem(key) || 'null')
      } catch (x) {}
      if (cached && Date.now() - cached.at < 15 * 6e4) data = cached.prices
      else {
        try {
          var ctl = new AbortController(),
            tmo = setTimeout(function () {
              ctl.abort()
            }, CGMS),
            j
          try {
            var r = await fetch(url, {
              credentials: 'omit',
              signal: ctl.signal,
              headers: { Accept: 'application/json' },
            })
            if (!r.ok) throw new Error('HTTP ' + r.status)
            j = await r.json()
          } finally {
            clearTimeout(tmo)
          }
          if (!j || !Array.isArray(j.prices)) throw new Error('no prices')
          data = j.prices.filter(function (p) {
            return (
              !Array.isArray(p) ||
              typeof p[0] !== 'number' ||
              !isFinite(p[0]) ||
              (p[0] >= s - MAXGAP && p[0] <= e + MAXGAP)
            )
          })
          if (okSeries(data))
            try {
              sessionStorage.setItem(key, JSON.stringify({ at: Date.now(), prices: data }))
            } catch (x) {}
        } catch (err) {
          if (cached) {
            data = cached.prices
            stale = true
          } else throw err
        }
      }
      var res = twap(data, s, e)
      $('obs').textContent = String(res.count)
      slot('gap', function () {
        $('gap').textContent = t('hours', { h: (res.gap / 36e5).toFixed(1) })
      })
      if (!res.ok && res.tail && e - res.cur <= MAXGAP && Date.now() - e < LAG) {
        slot('pstate', function () {
          $('twap').textContent = t('notYet')
          $('cov').textContent = t('waitFinal')
          $('pricestatus').textContent = t('justClosed')
        })
        return
      }
      if (!res.ok) {
        slot('pstate', function () {
          $('twap').textContent = t('na')
          $('cov').textContent = t('incomplete')
          $('pricestatus').textContent = t('failCov')
        })
        return
      }
      slot('pstate', function () {
        $('twap').textContent = '$' + res.avg.toFixed(6)
        $('cov').textContent = t('complete')
        $('pricestatus').textContent = t('srcDyn', { x: stale ? t('stale') : '' })
      })
      slot('chart', function () {
        chart(res, s, e)
      })
    }
    refresh()
    setInterval(function () {
      if (!document.hidden) refresh()
    }, POLL)
    document.addEventListener(
      'visibilitychange',
      function () {
        if (!document.hidden && Date.now() - lastRead >= POLL) refresh()
      },
      untilLeft
    )
    pricing().catch(function (e) {
      console.warn('pricing', e)
      delete SLOTS.gap
      delete SLOTS.chart
      slot('pstate', function () {
        $('twap').textContent = t('unavail')
        $('pricestatus').textContent = t('priceErr')
      })
      ;['obs', 'gap', 'cov'].forEach(function (i) {
        $(i).textContent = '\u2026'
      })
    })
    R.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('.copy')
      if (!b) return
      var v = b.getAttribute('data-copy')
      var done = function () {
        b.textContent = t('copied')
        setTimeout(function () {
          b.textContent = t('copy')
        }, 1400)
      }
      if (navigator.clipboard) navigator.clipboard.writeText(v).then(done, function () {})
    })
    var RM = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches
    var PALS = {
      light: {
        paper: ['rgba(70,52,46,.30)', 'rgba(104,70,54,.38)', 'rgba(170,92,52,.5)', 'rgba(235,120,60,.5)'],
        glow: [
          [26, 'rgba(245,158,11,.10)'],
          [12, 'rgba(255,122,47,.18)'],
          [5, 'rgba(255,122,47,.45)'],
          [2.2, 'rgba(245,158,11,.9)'],
          [0.9, 'rgba(240,88,122,.85)'],
        ],
        e1: '#a8501f',
        e2: '#7a3b1c',
        ash: '#6b5a52',
        ea: 0.5,
        aa: 0.3,
      },
      dark: {
        paper: ['rgba(30,18,13,.82)', 'rgba(44,25,17,.85)', 'rgba(110,46,22,.75)', 'rgba(232,104,44,.6)'],
        glow: [
          [26, 'rgba(245,130,40,.12)'],
          [12, 'rgba(255,110,47,.22)'],
          [5, 'rgba(255,110,47,.5)'],
          [2.2, 'rgba(255,160,60,.95)'],
          [0.9, 'rgba(244,96,130,.9)'],
        ],
        e1: '#e0702f',
        e2: '#a8461c',
        ash: '#8c7b70',
        ea: 0.6,
        aa: 0.4,
      },
    }
    var ROOT = document.documentElement,
      TKEY = 'oip10-theme',
      onTheme = []
    function isDark() {
      return ROOT.classList.contains('dark')
    }
    var PAL = isDark() ? PALS.dark : PALS.light
    function setTheme(dark) {
      if (dark) BT.setAttribute('data-theme', 'dark')
      else BT.removeAttribute('data-theme')
      PAL = dark ? PALS.dark : PALS.light
      onTheme.forEach(function (f) {
        f()
      })
    }
    if (window.MutationObserver)
      new MutationObserver(function () {
        setTheme(isDark())
      }).observe(ROOT, { attributes: true, attributeFilter: ['class'] })
    setTheme(isDark())
    if ($('thm'))
      $('thm').addEventListener('click', function () {
        setTheme(!isDark(), true)
      })
    I18N.on(function () {
      var b = $('thm')
      if (b) b.setAttribute('aria-label', isDark() ? t('themeLight') : t('themeDark'))
    })
    ;(function burn() {
      var cv = $('embers'),
        hero = $('hero')
      if (!cv) return
      var cx = cv.getContext('2d'),
        W = 0,
        H = 0,
        B = 0,
        dpr = 1,
        ps = [],
        raf = 0,
        vis = true,
        onscreen = true,
        last = 0,
        T0 = 0,
        PER = 24e3,
        MAXP = 34
      function size() {
        dpr = Math.min(window.devicePixelRatio || 1, 2)
        W = hero.clientWidth
        H = hero.clientHeight
        cv.width = (W * dpr) | 0
        cv.height = (H * dpr) | 0
        cx.setTransform(dpr, 0, 0, dpr, 0, 0)
        var st = hero.querySelector('.stats')
        B = Math.min(H, st ? st.offsetTop + 40 : H * 0.6)
        MAXP = W < 700 ? 18 : 34
        if (ps.length > MAXP) ps.length = MAXP
      }
      function nz(y, t2) {
        return (
          Math.sin(y * 0.021 + t2 * 31e-5) * 14 +
          Math.sin(y * 0.047 - t2 * 52e-5 + 1.7) * 7 +
          Math.sin(y * 0.11 + t2 * 9e-4 + 0.4) * 3
        )
      }
      function ease(p) {
        return p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2
      }
      function state(t2) {
        var c = Math.min(1, Math.max(0, t2 / PER)),
          p = -0.06 + 1.18 * ease(c)
        return { x: p * W, fade: 1 }
      }
      function front(t2, X) {
        var pts = [],
          n = Math.ceil(B / 8) + 1
        for (var i = 0; i <= n; i++) {
          var y = (i * B) / n
          pts.push([X + nz(y, t2) - y * 0.18, y])
        }
        return pts
      }
      function path(pts) {
        cx.beginPath()
        cx.moveTo(pts[0][0], pts[0][1])
        for (var i = 1; i < pts.length; i++) cx.lineTo(pts[i][0], pts[i][1])
      }
      var CT = 0
      function draw(t2, dt) {
        CT = t2
        var s = state(t2),
          pts = front(t2, s.x)
        cx.clearRect(0, 0, W, H)
        cx.globalCompositeOperation = 'source-over'
        if (s.x > -40) {
          cx.globalAlpha = s.fade
          path(pts)
          cx.lineTo(0, B)
          cx.lineTo(0, 0)
          cx.closePath()
          var g = cx.createLinearGradient(s.x - 260, 0, s.x + 20, 0)
          for (var gi = 0; gi < 4; gi++) g.addColorStop([0, 0.7, 0.93, 1][gi], PAL.paper[gi])
          cx.fillStyle = g
          cx.fill()
          var L = PAL.glow
          cx.lineJoin = 'round'
          cx.lineCap = 'round'
          for (var k = 0; k < L.length; k++) {
            path(pts)
            cx.lineWidth = L[k][0]
            cx.strokeStyle = L[k][1]
            cx.stroke()
          }
          if (dt && ps.length < MAXP && Math.random() < dt * (t2 >= PER ? 0.02 : 0.012)) {
            var q =
                t2 >= PER
                  ? [Math.random() * W, B * (0.15 + Math.random() * 0.85)]
                  : pts[(Math.random() * pts.length) | 0],
              a = Math.random() < 0.6
            ps.push({
              x: q[0],
              y: q[1],
              vx: -0.01 + Math.random() * 0.03,
              vy: -(0.012 + Math.random() * 0.03),
              r: a ? 0.7 + Math.random() * 0.9 : 0.5 + Math.random() * 0.7,
              l: 1,
              d: 25e-5 + Math.random() * 3e-4,
              e: a,
            })
          }
        }
        cx.globalAlpha = 1
        for (var i = ps.length - 1; i >= 0; i--) {
          var p = ps[i]
          if (dt) {
            p.x += p.vx * dt + Math.sin((p.y + t2 * 0.05) * 0.02) * 0.08
            p.y += p.vy * dt
            p.l -= p.d * dt
          }
          if (p.l <= 0 || p.y < -4) {
            ps.splice(i, 1)
            continue
          }
          cx.globalAlpha = Math.min(1, p.l * 1.6) * (p.e ? PAL.ea : PAL.aa)
          cx.fillStyle = p.e ? (p.l > 0.5 ? PAL.e1 : PAL.e2) : PAL.ash
          cx.beginPath()
          cx.arc(p.x, p.y, p.r, 0, 6.283)
          cx.fill()
        }
        cx.globalAlpha = 1
        cx.globalCompositeOperation = 'destination-in'
        var m = cx.createLinearGradient(0, 0, 0, B)
        m.addColorStop(0, 'rgba(0,0,0,1)')
        m.addColorStop(0.55, 'rgba(0,0,0,.9)')
        m.addColorStop(1, 'rgba(0,0,0,0)')
        cx.fillStyle = m
        cx.fillRect(0, 0, W, H)
        cx.globalCompositeOperation = 'source-over'
      }
      function frame(t2) {
        raf = 0
        var dt = Math.min(50, t2 - (last || t2))
        last = t2
        var e = t2 - T0
        draw(e, dt)
        go()
      }
      var FZ = false
      function go() {
        if (!raf && vis && onscreen && !RM && !FZ) raf = requestAnimationFrame(frame)
      }
      function stop() {
        if (raf) cancelAnimationFrame(raf)
        raf = 0
        last = 0
      }
      size()
      T0 = performance.now()
      draw(RM ? PER : 0, 0)
      window.__burnT = function (c) {
        FZ = true
        stop()
        ps = []
        for (var j = 0; j < 40; j++) draw(PER * c - (40 - j) * 30, 30)
        draw(PER * c, 0)
      }
      window.addEventListener(
        'resize',
        function () {
          size()
          if (RM || !raf) draw(CT, 0)
        },
        untilLeft
      )
      onTheme.push(function () {
        if (RM || !raf) draw(CT, 0)
      })
      window.__burnCT = function () {
        return CT
      }
      if (RM) return
      document.addEventListener(
        'visibilitychange',
        function () {
          vis = !document.hidden
          vis ? go() : stop()
        },
        untilLeft
      )
      if ('IntersectionObserver' in window)
        new IntersectionObserver(function (es) {
          onscreen = es[0].isIntersecting
          onscreen ? go() : stop()
        }).observe(hero)
      go()
    })()
    ;(function flow() {
      var f = $('flow')
      if (!f) return
      var bx = f.querySelectorAll('.fbox'),
        lbl = $('fstep'),
        n = bx.length,
        k = 0,
        tm = 0,
        on = false,
        fl = f.querySelector('.fl'),
        cs = []
      function meas() {
        var r = fl.getBoundingClientRect()
        cs = []
        for (var j = 0; j < n; j++) {
          var b = bx[j].querySelector('i').getBoundingClientRect()
          cs.push(b.top + b.height / 2 - r.top)
        }
        fl.style.setProperty('--t0', cs[0] + 'px')
        fl.style.setProperty('--len', cs[n - 1] - cs[0] + 'px')
        fl.style.setProperty('--fill', (cs[k] || cs[0]) - cs[0] + 'px')
      }
      meas()
      window.addEventListener('resize', meas, untilLeft)
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(meas)
      function show(i) {
        for (var j = 0; j < n; j++) {
          bx[j].classList.toggle('cur', j === i)
          bx[j].classList.toggle('done', j < i)
        }
        lbl.textContent = t('step', { i: i + 1, n })
        k = i
        if (cs.length) fl.style.setProperty('--fill', cs[i] - cs[0] + 'px')
      }
      I18N.on(function () {
        lbl.textContent = RM ? t('steps', { n }) : t('step', { i: k + 1, n })
        requestAnimationFrame(meas)
      })
      if (RM) {
        f.classList.add('static')
        lbl.textContent = t('steps', { n })
        return
      }
      f.classList.add('anim')
      show(0)
      function tick() {
        k = (k + 1) % n
        show(k)
        tm = setTimeout(tick, k === n - 1 ? 3200 : 2e3)
      }
      if ('IntersectionObserver' in window)
        new IntersectionObserver(
          function (es) {
            var v = es[0].isIntersecting
            if (v && !on) {
              on = true
              tm = setTimeout(tick, 2e3)
            } else if (!v && on) {
              on = false
              clearTimeout(tm)
            }
          },
          { threshold: 0.35 }
        ).observe(f)
      else tm = setTimeout(tick, 2e3)
    })()
  })()
}
