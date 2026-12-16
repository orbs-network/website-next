/**
 * The OIP-10 burn tracker app, mounted into its `#bt-host` shadow root (SPEC
 * RB-19).
 *
 * Three blocks from the reference, in the order its page runs them:
 *
 *  1. (The reference's "Show all N burns" toggle is gone: the history shows
 *     the last four weeks and folds older burns into an "Older burns (N)" row,
 *     drawn by the app's `rows` slot. Its label comes from the rebuild catalog
 *     (`rb.common.script.burnOlder`), passed in.)
 *  2. The app's dictionary code, from the reference's `assets/burn/i18n.js`.
 *     The language follows the page's `<html lang>`. Its strings are in
 *     `burn-dict.js`, which the server's markup shares.
 *  3. The app, from the reference's `assets/burn/app.js`. Its data code (RPC
 *     reads through `/api/oip10-burn/rpc/`, prices through
 *     `/api/oip10-burn/prices/`, and all their validation) is the reference's,
 *     except where the history comes from: the reference scanned Ethereum
 *     from the deployment block on every visit, and this reads it from
 *     `/api/oip10-burn/history/` (cached on the server) and scans only from
 *     the head that names. Its other changes are UI (shadow root scoping,
 *     theme, no top bar or footer).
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
 *  - States. The app marks the root `data-chain` and `data-price` (`ready`,
 *    `none` for prices that draw no chart, or `error`), where the reference
 *    left an ellipsis or "Unavailable" at full figure size; the stylesheet
 *    draws loading and unavailable from them (see `burn-markup.ts`).
 */
import { BURN_CSS } from './burn-styles'
import { BURN_MARKUP } from './burn-markup'
import { BURN_DICT } from './burn-dict'
import { parseHistory, splitRecent } from './burn-history'

/**
 * @param {HTMLElement} container holding the server-rendered `#bt-host`, or
 *   where to add one
 * @param {AbortSignal} signal aborting it tears the app down
 * @param {{ older: string }} labels the older burns row's label, in the
 *   page's language; `{n}` in it is how many burns the row holds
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

  /* 2. The dictionary (reference assets/burn/i18n.js). */
  ;(function () {
    'use strict'
    var D = BURN_DICT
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
    /* The date alone, in the form `date` uses for the language: one date format per page. */
    function day(ms) {
      var d = new Date(ms)
      if (cur === 'ko')
        return d.getUTCFullYear() + '\uB144 ' + (d.getUTCMonth() + 1) + '\uC6D4 ' + d.getUTCDate() + '\uC77C'
      if (cur === 'ja')
        return d.getUTCFullYear() + '\u5E74' + (d.getUTCMonth() + 1) + '\u6708' + d.getUTCDate() + '\u65E5'
      return d.toLocaleDateString('en-GB', { timeZone: 'UTC', day: 'numeric', month: 'short', year: 'numeric' })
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
      day,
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
      day: function (ms) {
        return new Date(ms).toISOString().slice(0, 10)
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
    /*
      The history up to a recent head, from the server's cache, checked as
      strictly as an RPC reply (`burn-history.ts`). The live head is then
      reached through the RPC route, as every later poll does.
    */
    function history() {
      var ctl = new AbortController(),
        t2 = setTimeout(function () {
          ctl.abort()
        }, RPCMS)
      return fetch('/api/oip10-burn/history/', {
        credentials: 'omit',
        signal: ctl.signal,
        headers: { Accept: 'application/json' },
      })
        .then(function (r) {
          if (!r.ok) throw new Error('history ' + r.status)
          return r.json()
        })
        .then(function (j) {
          return parseHistory(j, DEPLOY)
        })
        .finally(function () {
          clearTimeout(t2)
        })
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
      older(0)
    }
    /*
      The "Older burns (N)" row under the last four weeks: a button that shows
      or hides the `#older` rows, in the site's expandable row style (a blue +
      that turns into a cross). Open or closed survives each refresh's redraw.
    */
    var OPEN = false
    function older(n) {
      var more = $('more'),
        rest = $('older'),
        b = $('morebtn')
      more.hidden = !n
      rest.hidden = !n || !OPEN
      if (!n) rest.textContent = ''
      b.setAttribute('aria-expanded', String(!!n && OPEN))
      b.firstChild.textContent = labels.older.replace('{n}', String(n))
    }
    $('morebtn').addEventListener('click', function () {
      OPEN = !OPEN
      $('older').hidden = !OPEN
      $('morebtn').setAttribute('aria-expanded', String(OPEN))
    })
    function nf(n) {
      return n.toLocaleString(I18N.lang())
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
      // The server's CONFIRMATIONS: below this depth its history is final.
      FINAL = 128,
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
      /*
        What is already known: this page's last read, rescanned from `REORG`
        blocks below its head, or on the first read the server's history,
        which can be minutes old and is rescanned from `FINAL` blocks below
        its head, as the full scan it replaces would have read it. Never from
        above the live head, should the server's node be ahead.
      */
      var first = !ST.head
      var prior = first ? await retry(history) : ST
      var from = Math.min(head, Math.max(DEPLOY, prior.head - (first ? FINAL : REORG)))
      var logs = prior.logs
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
      Object.keys(prior.ts).forEach(function (b) {
        if (parseInt(b, 16) < from) ts[b] = prior.ts[b]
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
      BT.setAttribute('data-chain', 'ready')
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
        var unfunded = BigInt(bal) === 0n
        slot('latest', function () {
          $('latest').textContent = t('noneYet')
          $('latesthint').textContent = unfunded ? t('firstNf') : t('first')
        })
      }
      slot('rows', function () {
        if (!logs.length) return emptyRow(t('noBurns'))
        var split = splitRecent(
          logs.slice().reverse(),
          function (l) {
            return ts[l.blockNumber]
          },
          Date.now()
        )
        function fill(body, list) {
          var fr = document.createDocumentFragment()
          list.forEach(function (l) {
            var tr = document.createElement('tr'),
              c = td(t('thExec'))
            c.textContent = I18N.date(ts[l.blockNumber])
            tr.appendChild(c)
            c = td(t('thBurned'))
            c.textContent = fmt(l.v)
            tr.appendChild(c)
            c = td(t('thBlock'))
            c.textContent = nf(parseInt(l.blockNumber, 16))
            tr.appendChild(c)
            c = td(t('thEvidence'))
            c.appendChild(link('https://etherscan.io/tx/' + l.transactionHash, t('viewExec')))
            tr.appendChild(c)
            fr.appendChild(tr)
          })
          body.textContent = ''
          body.appendChild(fr)
        }
        fill($('rows'), split.recent)
        fill($('older'), split.older)
        older(split.older.length)
      })
      slot('blockinfo', function () {
        var bi = $('blockinfo')
        bi.textContent = t('blockPre')
        bi.appendChild(link('https://etherscan.io/block/' + head, nf(head)))
        var post = t('blockPost')
        if (post) bi.appendChild(document.createTextNode(post))
      })
      $('netdot').className = 'dot ok'
    }
    function chainFail() {
      BT.setAttribute('data-chain', 'error')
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
      /*
        Day labels are HTML over the chart, not SVG text: the SVG stretches to
        its box (`preserveAspectRatio="none"`), which squeezed 10-unit text to
        about 5px wide on a phone. Placed where the reference's SVG text was.
      */
      var g = '',
        days = ''
      for (var k = 0; k <= 7; k++) {
        var x = X(s + k * DAY)
        g += '<line x1="' + x + '" x2="' + x + '" y1="8" y2="' + (H - 22) + '" stroke="#e2e2e2" class="cg"/>'
        if (k < 7)
          days +=
            '<span class="ct" style="left:' +
            (((x + 4) / W) * 100).toFixed(3) +
            '%">' +
            t('days').split(',')[k] +
            '</span>'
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
        '" stroke="#da88de" stroke-width="2" stroke-dasharray="6 5" vector-effect="non-scaling-stroke"/></svg>' +
        '<div class="cx" aria-hidden="true">' +
        days +
        '</div>'
    }
    async function pricing() {
      var s = weekStart(Date.now()),
        e = s + WEEK
      var url = '/api/oip10-burn/prices/'
      slot('weeklbl', function () {
        $('weeklbl').textContent = t('week', { s: I18N.day(s), e: I18N.day(e) })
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
        BT.setAttribute('data-price', 'none')
        slot('pstate', function () {
          $('twap').textContent = t('notYet')
          $('cov').textContent = t('waitFinal')
          $('pricestatus').textContent = t('justClosed')
        })
        return
      }
      if (!res.ok) {
        BT.setAttribute('data-price', 'none')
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
      BT.setAttribute('data-price', 'ready')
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
      BT.setAttribute('data-price', 'error')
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
        /*
          Faded in over the top 48px as well as out at the bottom: the front
          and its glow used to end in a hard line at the hero's top edge.
        */
        var m = cx.createLinearGradient(0, 0, 0, B)
        m.addColorStop(0, 'rgba(0,0,0,0)')
        m.addColorStop(Math.min(0.3, 48 / B), 'rgba(0,0,0,1)')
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
        on = false
      /*
        The site's numbered step style (design system section 2): each step's
        rule and number mark it upcoming, current or completed. The reference's
        circles and the connector line they sat on, measured here, are gone.
      */
      function show(i) {
        for (var j = 0; j < n; j++) {
          bx[j].classList.toggle('cur', j === i)
          bx[j].classList.toggle('done', j < i)
        }
        lbl.textContent = t('step', { i: i + 1, n })
        k = i
      }
      I18N.on(function () {
        lbl.textContent = RM ? t('steps', { n }) : t('step', { i: k + 1, n })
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
