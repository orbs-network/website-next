import type { CSSProperties, ReactNode } from 'react'
import { initialChart } from './perps-chart'
import { ASKS, BIDS, CANDLES, TRADES, type BookRow } from './perps-hero-data'

/** Props for an element holding one catalog string: the words and their language (#103). */
export type StringProps = { lang?: 'en'; children: ReactNode }

/** One order-book line: price, size, running total, with its depth bar. */
function BookLine({ side, row }: { side: 'a' | 'b'; row: BookRow }) {
  const [price, size, total, depth] = row
  return (
    <div className={`r ${side}`} style={{ '--d': depth } as CSSProperties}>
      <span>{price}</span>
      <span>{size}</span>
      <span>{total}</span>
    </div>
  )
}

/**
 * The dPERPS hero's exchange screen (SPEC RB-06), finished and still; `PerpsHero`
 * scales it and starts the engine on it. Plain (not async) so stories can render
 * it with a fixture catalog.
 *
 * The figures are the reference's; the engine rewrites them from the first
 * tick. The whole screen is `aria-hidden` inside `PerpsHero`, whose
 * `role="img"` label describes it.
 */
export function PerpsHeroScreen({
  s,
  volume,
  poweredBy,
  docs,
  privacy,
  positionsMarket,
}: {
  s: (key: string) => StringProps
  /** "Volume 1.24 K", its figure marked \`data-vl\` for the engine. */
  volume: StringProps
  /** "Powered by [mark] Orbs". */
  poweredBy: StringProps
  /** The status bar's "Docs" and "Privacy Policy", from the shared catalog. */
  docs: StringProps
  privacy: StringProps
  /** The positions table's first column, where a locale overrides the shared "Market". */
  positionsMarket?: StringProps
}) {
  const chart = initialChart(CANDLES)
  return (
    <div className="ppx-win">
      <div className="ppx-bar">
        <span className="dots">
          <i />
          <i />
          <i />
        </span>
        <span className="url">
          <svg viewBox="0 0 24 24">
            <path d="M7 11V8a5 5 0 0 1 10 0v3M5 11h14v10H5z" />
          </svg>
          <span className="sk">
            <span>
              trade.yourexchange.xyz
              <em>/trade/BTC</em>
            </span>
            <span>
              trade.alphacallers.xyz
              <em>/trade/BTC</em>
            </span>
            <span>
              perps.yourdex.xyz
              <em>/trade/BTC</em>
            </span>
            <span>
              trade.signalroom.xyz
              <em>/trade/BTC</em>
            </span>
          </span>
        </span>
        <span className="live" lang={s('screen.live').lang}>
          <i />
          {s('screen.live').children}
        </span>
      </div>
      <div className="ppx-nav">
        <span className="sk ppx-logo">
          <i>
            <svg viewBox="0 0 24 24">
              <circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" strokeWidth="3" />
              <circle cx="12" cy="12" r="3.2" fill="currentColor" />
            </svg>
          </i>
          <i>
            <svg viewBox="0 0 24 24">
              <path d="M12 2.5 22 20.5H2z" fill="currentColor" />
              <path d="M12 10.5 15.6 17H8.4z" fill="#101217" />
            </svg>
          </i>
          <i>
            <svg viewBox="0 0 24 24">
              <path d="M12 1.8 21 7v10l-9 5.2L3 17V7z" fill="currentColor" />
              <path d="M12 7.5 16 9.8v4.4l-4 2.3-4-2.3V9.8z" fill="#101217" />
            </svg>
          </i>
          <i>
            <svg viewBox="0 0 24 24">
              <path d="M3 20h4V11H3zm7 0h4V4h-4zm7 0h4v-6h-4z" fill="currentColor" />
            </svg>
          </i>
        </span>
        <span className="sk ppx-name">
          <b {...s('screen.brand.yourExchange')} />
          <b {...s('screen.brand.alphaCallers')} />
          <b {...s('screen.brand.yourDex')} />
          <b {...s('screen.brand.signalRoom')} />
        </span>
        <span className="tabs">
          <span {...s('screen.nav.swap')} />
          <span className="on" {...s('screen.nav.perps')} />
          <span {...s('screen.nav.referrals')} />
          <span {...s('screen.nav.points')} />
          <span {...s('screen.nav.portfolio')} />
          <span {...s('screen.nav.pool')} />
          <span {...s('screen.nav.farm')} />
          <span {...s('screen.nav.more')} />
        </span>
        <span className="right">
          <span className="chain">
            <i />▾
          </span>
          <span className="glb">
            <svg viewBox="0 0 24 24">
              <path d="M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18" />
            </svg>
          </span>
          <span className="conn">0x7a3f...c21e</span>
        </span>
      </div>
      <div className="ppx-grid">
        <div className="ppx-p ppx-mkt">
          <div className="pair">
            <span className="star">☆</span>
            <span className="coin">₿</span>
            <b>BTC-USDT</b>
            <span className="car">▾</span>
            <span className="pill">50x</span>
          </div>
          <dl className="stats">
            <div>
              <dt {...s('screen.stats.mark')} />
              <dd data-mark="">64,231.2</dd>
            </div>
            <div className="s-ix">
              <dt {...s('screen.stats.index')} />
              <dd data-index="">64,228.8</dd>
            </div>
            <div>
              <dt {...s('screen.stats.change')} />
              <dd data-chg="" className="up">
                +751.2 / +1.18%
              </dd>
            </div>
            <div className="s-vol">
              <dt {...s('screen.stats.volume')} />
              <dd data-vol="">$1,284,503,913</dd>
            </div>
            <div className="s-oi">
              <dt {...s('screen.stats.openInterest')} />
              <dd data-oi="">$412,380,116</dd>
            </div>
            <div>
              <dt className="ul" {...s('screen.stats.funding')} />
              <dd>
                <span className="up">0.0100%</span> <span data-cd="">03:29:56</span>
              </dd>
            </div>
          </dl>
        </div>
        <div className="ppx-p ppx-chart">
          <div className="tb">
            <span>5m</span>
            <span className="on">1h</span>
            <span>D</span>
            <span className="car">▾</span>
            <i className="sep" />
            <svg viewBox="0 0 24 24">
              <path d="M7 4v16M5 8h4v8H5zM17 4v16M15 6h4v8h-4z" />
            </svg>
            <i className="sep" />
            <span className="fx">
              <em>f</em>x Indicators
            </span>
            <span className="sp" />
            <svg viewBox="0 0 24 24">
              <path d="M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM4 12h2M18 12h2M12 4v2M12 18v2M6.3 6.3l1.4 1.4M16.3 16.3l1.4 1.4M6.3 17.7l1.4-1.4M16.3 7.7l1.4-1.4" />
            </svg>
            <svg viewBox="0 0 24 24">
              <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />
            </svg>
          </div>
          <div className="body">
            <div className="tools">
              <svg viewBox="0 0 24 24">
                <path d="M12 4v16M4 12h16" />
              </svg>
              <svg viewBox="0 0 24 24">
                <path d="M5 19 19 5" />
              </svg>
              <svg viewBox="0 0 24 24">
                <path d="M4 7h16M4 12h16M4 17h16" />
              </svg>
              <svg viewBox="0 0 24 24">
                <path d="M5 18 9 7l6 10 4-11" />
              </svg>
              <svg viewBox="0 0 24 24">
                <path d="M4 6h16M4 10h11M4 14h16M4 18h8" />
              </svg>
              <svg viewBox="0 0 24 24">
                <path d="M5 19c4-1 6-5 8-9l4-4 2 2-4 4c-4 2-8 4-10 7" />
              </svg>
              <svg viewBox="0 0 24 24">
                <path d="M7 5h10M12 5v14" />
              </svg>
              <svg viewBox="0 0 24 24">
                <path d="M9 10h.01M15 10h.01M8.5 14.5c2 2 5 2 7 0M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18" />
              </svg>
              <svg viewBox="0 0 24 24">
                <path d="M4 16 16 4l4 4L8 20zM8 12l2 2M11 9l2 2" />
              </svg>
              <svg viewBox="0 0 24 24">
                <path d="M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM20 20l-4-4M8 11h6M11 8v6" />
              </svg>
            </div>
            <div className="plot">
              <div className="leg" dangerouslySetInnerHTML={{ __html: chart.legend }} />
              <div className="vlab" {...volume} />
              <svg
                className="ppx-svg"
                viewBox="0 0 586 300"
                preserveAspectRatio="none"
                dangerouslySetInnerHTML={{ __html: chart.svg }}
              />
            </div>
            <div className="ax" dangerouslySetInnerHTML={{ __html: chart.axis }} />
          </div>
          <div className="tx">
            <span>21</span>
            <span>22</span>
            <span>23</span>
            <span>24</span>
            <span>25</span>
          </div>
          <div className="rg">
            <span>5y</span>
            <span>1y</span>
            <span>6m</span>
            <span>3m</span>
            <span>1m</span>
            <span>5d</span>
            <span>1d</span>
            <svg viewBox="0 0 24 24">
              <path d="M4 6h16v14H4zM4 10h16M8 3v5M16 3v5" />
            </svg>
            <span className="sp" />
            <span data-clock="">00:54:54 UTC</span>
            <span>%</span>
            <span>log</span>
            <span className="on">auto</span>
          </div>
        </div>
        <div className="ppx-p ppx-book">
          <div className="bh">
            <span className="on" {...s('screen.book.orderBook')} />
            <span {...s('screen.book.trades')} />
            <span className="sp" />
            <span className="sel">0.1 ▾</span>
          </div>
          <div className="ch">
            <span {...s('screen.book.price')} />
            <span {...s('screen.book.size')} />
            <span {...s('screen.book.total')} />
          </div>
          <div className="asks">
            {ASKS.map((r) => (
              <BookLine key={r[0]} side="a" row={r} />
            ))}
          </div>
          <div className="spr">
            <span {...s('screen.book.spread')} />
            <span>0.1</span>
            <span data-sp="">0.0002%</span>
          </div>
          <div className="bids">
            {BIDS.map((r) => (
              <BookLine key={r[0]} side="b" row={r} />
            ))}
          </div>
        </div>
        <div className="ppx-p ppx-ord">
          <div className="ot">
            <span className="on" {...s('screen.order.market')} />
            <span {...s('screen.order.limit')} />
          </div>
          <div className="side" data-side="long">
            <span {...s('screen.order.buyLong')} />
            <span {...s('screen.order.sellShort')} />
          </div>
          <div className="lev">
            <span {...s('screen.order.leverage')} />
            <b>20x ▾</b>
          </div>
          <div className="kv">
            <span {...s('screen.order.available')} />
            <b>2,418.60 USDC</b>
          </div>
          <div className="kv">
            <span {...s('screen.order.currentPosition')} />
            <b>
              <i data-cur="">0.150 BTC</i>
            </b>
          </div>
          <div className="in">
            <span {...s('screen.order.size')} />
            <b data-size="">0.188</b>
            <span className="u">BTC ▾</span>
          </div>
          <div className="sl">
            <div className="tr" style={{ '--p': '25%' } as CSSProperties}>
              <i className="f" />
              <s />
              <s />
              <s />
              <s />
              <s />
              <i className="k" />
            </div>
            <span className="pc" data-pct="">
              25%
            </span>
          </div>
          <div className="ck">
            <span lang={s('screen.order.reduceOnly').lang}>
              <i />
              {s('screen.order.reduceOnly').children}
            </span>
            <span lang={s('screen.order.tpsl').lang}>
              <i className="on" />
              {s('screen.order.tpsl').children}
            </span>
          </div>
          <div className="tpsl">
            <div className="in sm">
              <span>TP</span>
              <b data-tp="">65,516</b>
            </div>
            <div className="in sm">
              <span>SL</span>
              <b data-sl="">63,268</b>
            </div>
          </div>
          <div className="buy" data-buy="" {...s('screen.order.buyLong')} />
          <div className="info">
            <div className="kv">
              <span className="ul" {...s('screen.order.liquidation')} />
              <b>
                <i data-liq="">61,341.0</i>
              </b>
            </div>
            <div className="kv">
              <span {...s('screen.order.value')} />
              <b>
                <i data-val="">12,075.5 USDC</i>
              </b>
            </div>
            <div className="kv">
              <span className="ul" {...s('screen.order.marginRequired')} />
              <b>
                <i data-mr="">603.78 USDC</i>
              </b>
            </div>
            <div className="kv">
              <span {...s('screen.order.buyingPower')} />
              <b>48,372.0 USDC</b>
            </div>
          </div>
        </div>
        <div className="ppx-p ppx-pos">
          <div className="pt">
            <span className="on" lang={s('screen.positions.positions').lang}>
              {s('screen.positions.positions').children} <i data-pc="">2</i>
            </span>
            <span lang={s('screen.positions.openOrders').lang}>
              {s('screen.positions.openOrders').children} <i>1</i>
            </span>
            <span {...s('screen.positions.tradeHistory')} />
            <span {...s('screen.positions.fundingHistory')} />
            <span {...s('screen.positions.orderHistory')} />
            <span {...s('screen.positions.transfers')} />
          </div>
          <div className="ph">
            <span {...(positionsMarket ?? s('screen.order.market'))} />
            <span {...s('screen.order.size')} />
            <span {...s('screen.positions.entryPrice')} />
            <span {...s('screen.positions.markPrice')} />
            <span {...s('screen.positions.liqPrice')} />
            <span>PnL (ROE)</span>
            <span>TP / SL</span>
            <span {...s('screen.positions.close')} />
          </div>
          <div className="rows" data-rows="">
            <div className="pr">
              <span className="m">
                <b>BTC-USDT</b>
                <i className="up">20x</i>
              </span>
              <span className="up">0.150 BTC</span>
              <span>64,108.6</span>
              <span data-mk="">64,231.2</span>
              <span>61,223.7</span>
              <span className="up" data-pl="">
                +18.39 USDC <em>(+3.82%)</em>
              </span>
              <span className="tpsl">65,391 / 63,147</span>
              <span>
                <u {...s('screen.order.market')} />
              </span>
            </div>
            <div className="pr">
              <span className="m">
                <b>ETH-USDT</b>
                <i className="dn">10x</i>
              </span>
              <span className="dn">1.200 ETH</span>
              <span>3,428.4</span>
              <span data-mk="">3,412.6</span>
              <span>3,737.0</span>
              <span className="up" data-pl="">
                +18.96 USDC <em>(+4.61%)</em>
              </span>
              <span className="tpsl">3,360 / 3,480</span>
              <span>
                <u {...s('screen.order.market')} />
              </span>
            </div>
          </div>
        </div>
        <div className="ppx-p ppx-trd">
          <div className="bh">
            <span className="on" {...s('screen.book.trades')} />
            <span className="sp" />
            <span className="sel">BTC-USDT</span>
          </div>
          <div className="ch">
            <span {...s('screen.book.price')} />
            <span {...s('screen.book.size')} />
            <span {...s('screen.trades.time')} />
          </div>
          <div className="list" data-trades="">
            {TRADES.map(([side, price, size, time]) => (
              <div key={time} className={`r ${side}`}>
                <span>{price}</span>
                <span>{size}</span>
                <span>{time}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="ppx-p ppx-acct">
          <div className="dw">
            <span {...s('screen.account.deposit')} />
            <span {...s('screen.account.withdraw')} />
          </div>
          <b className="t" {...s('screen.account.equity')} />
          <div className="kv">
            <span className="ul" {...s('screen.account.walletBalance')} />
            <b>$2,418.60</b>
          </div>
          <div className="kv">
            <span className="ul" {...s('screen.account.marginBalance')} />
            <b>
              <i data-mb="">$2,455.95</i>
            </b>
          </div>
          <div className="kv">
            <span className="ul" {...s('screen.account.maintenanceMargin')} />
            <b>
              <i data-mm="">$54.92</i>
            </b>
          </div>
          <div className="kv">
            <span className="ul" {...s('screen.account.unrealizedPnl')} />
            <b>
              <i data-upl="" className="up">
                +$37.35
              </i>
            </b>
          </div>
          <div className="kv">
            <span {...s('screen.account.marginRatio')} />
            <b>
              <i data-mrt="">2.24%</i>
            </b>
          </div>
        </div>
      </div>
      <div className="ppx-st">
        <span className="on" lang={s('screen.status.online').lang}>
          <i />
          {s('screen.status.online').children}
        </span>
        <span className="pw" {...poweredBy} />
        <span className="sp" />
        <em {...s('screen.status.exampleValues')} />
        <span {...docs} />
        <span {...s('screen.status.support')} />
        <span {...s('screen.status.terms')} />
        <span {...privacy} />
      </div>
      <div className="ppx-toasts" data-toasts="" />
    </div>
  )
}
