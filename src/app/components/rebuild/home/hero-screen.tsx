import type { CSSProperties, ReactNode } from 'react'
import { initialChart } from './hero-chart'
import { HeroExchange } from './hero-exchange'

/** Props for an element holding one catalog string: the words and their language (#103). */
export type StringProps = (key: string) => { lang?: 'en'; children: ReactNode }

const d = (v: number) => ({ '--d': v }) as CSSProperties

/**
 * The hero's trading screen, finished and still; `HeroExchange` animates it.
 * Plain (not async) so stories can render it with a fixture catalog.
 *
 * Everything inside `.hx` but its label is `aria-hidden`: it is an animated
 * illustration, and its `role="img"` label describes what it shows.
 */
export function HeroScreen({
  s,
  label,
  labelLang,
  orderToast,
  positionsMarket,
}: {
  s: StringProps
  label: string
  labelLang?: 'en'
  /** The catalog's "Long 20x, {size} BTC", placeholder left in. */
  orderToast: string
  /** The positions table's first column, where a locale overrides the shared "Market". */
  positionsMarket?: ReturnType<StringProps>
}) {
  const chart = initialChart()
  return (
    <HeroExchange orderToast={orderToast}>
      <div className="halo" aria-hidden="true" />
      <div className="hx" role="img" aria-label={label} lang={labelLang}>
        <div className="hx-bar" aria-hidden="true">
          <span className="hx-dots">
            <i />
            <i />
            <i />
          </span>
          <span className="hx-url">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden="true">
              <rect x="5" y="11" width="14" height="10" rx="1.5" />
              <path d="M8 11V8a4 4 0 018 0v3" />
            </svg>
            <span className="sk">
              <span>trade.yourexchange.xyz</span>
              <span>trade.alphacallers.xyz</span>
              <span>perps.yourdex.xyz</span>
              <span>trade.signalroom.xyz</span>
            </span>
          </span>
          <span className="hx-live" lang={s('hero.screen.live').lang}>
            <i />
            {s('hero.screen.live').children}
          </span>
        </div>
        <div className="hx-nav" aria-hidden="true">
          <span className="hx-brand">
            <span className="hx-mark sk">
              <span>
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M6 5l6 7 6-7M12 12v7" />
                </svg>
              </span>
              <span>
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.4"
                  strokeLinejoin="round"
                  strokeLinecap="round"
                >
                  <path d="M12 4.5L19.5 19h-15z" />
                  <path d="M8.6 14h6.8" />
                </svg>
              </span>
              <span>
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M5 9h13l-3.5-3.5M19 15H6l3.5 3.5" />
                </svg>
              </span>
              <span>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round">
                  <path d="M6 18.5v-4M12 18.5V10M18 18.5V5.5" />
                </svg>
              </span>
            </span>
            <span className="hx-name sk">
              <b {...s('hero.screen.brand1')} />
              <b {...s('hero.screen.brand2')} />
              <b {...s('hero.screen.brand3')} />
              <b {...s('hero.screen.brand4')} />
            </span>
          </span>
          <span className="hx-tabs">
            <span {...s('hero.screen.tabSwap')} />
            <span className="on" {...s('hero.screen.tabPerps')} />
            <span {...s('hero.screen.tabPortfolio')} />
            <span {...s('hero.screen.tabPoints')} />
          </span>
          <span className="hx-connect" {...s('hero.screen.connect')} />
        </div>
        <div className="hx-main" aria-hidden="true">
          <div className="hx-mkt">
            <div className="hx-sym">
              <span className="hx-coin">B</span>
              <b>BTC-USDT</b>
              <span className="hx-caret" />
              <span className="hx-lev">50x</span>
            </div>
            <dl className="hx-stats">
              <div>
                <dt {...s('hero.screen.mark')} />
                <dd data-mark="">64,218.4</dd>
              </div>
              <div>
                <dt {...s('hero.screen.nextFunding')} />
                <dd data-cd="">3h 29m</dd>
              </div>
              <div>
                <dt {...s('hero.screen.volume24h')} />
                <dd data-vol="">1.28B USDT</dd>
              </div>
            </dl>
          </div>
          <div className="hx-chart">
            <div className="hx-tf">
              <span>15m</span>
              <span className="on">1h</span>
              <span>4h</span>
              <span>D</span>
            </div>
            <div className="hx-plot">
              {/* Built from numbers only (hero-chart.ts), and redrawn by the engine. */}
              <svg
                className="hx-svg"
                viewBox="0 0 400 240"
                preserveAspectRatio="none"
                dangerouslySetInnerHTML={{ __html: chart.svg }}
              />
              <div className="hx-axis" dangerouslySetInnerHTML={{ __html: chart.axis }} />
              <span className="hx-tag" style={{ top: chart.tagTop }}>
                64,218.4
              </span>
              <span className="hx-vl" {...s('hero.screen.vol')} />
            </div>
          </div>
          <div className="hx-book">
            <div className="hx-bh">
              <span {...s('hero.screen.price')} />
              <span {...s('hero.screen.size')} />
            </div>
            <div className="hx-asks">
              {ASKS.map(([p, q, depth]) => (
                <div key={p} className="hx-r a" style={d(depth)}>
                  <span>{p}</span>
                  <span>{q}</span>
                </div>
              ))}
            </div>
            <div className="hx-mid">
              <b data-last="">64,218.4</b>
              <span {...s('hero.screen.spread')} />
            </div>
            <div className="hx-bids">
              {BIDS.map(([p, q, depth]) => (
                <div key={p} className="hx-r b" style={d(depth)}>
                  <span>{p}</span>
                  <span>{q}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="hx-order">
            <div className="hx-ot">
              <span className="on" {...s('hero.screen.market')} />
              <span {...s('hero.screen.limit')} />
            </div>
            <div className="hx-side">
              <span className="on" {...s('hero.screen.buyLong')} />
              <span {...s('hero.screen.sellShort')} />
            </div>
            <div className="hx-lvr">
              <span {...s('hero.screen.leverage')} />
              <b>20x</b>
            </div>
            <div className="hx-in">
              <span {...s('hero.screen.sizeLabel')} />
              <b data-size="">0.150</b>
              <em>BTC</em>
            </div>
            <div className="hx-sl" style={{ '--p': '37.5%' } as CSSProperties}>
              <i className="f" />
              <s className="on" />
              <s className="on" />
              <s />
              <s />
              <s />
              <i className="k" />
            </div>
            <div className="hx-buy" {...s('hero.screen.buyLong')} />
            <div className="hx-kv">
              <span {...s('hero.screen.liquidation')} />
              <b>61,028.4</b>
            </div>
            <div className="hx-kv hx-kv2">
              <span {...s('hero.screen.margin')} />
              <b data-margin="">481.6 USDC</b>
            </div>
            <div className="hx-note">
              <div className="hx-avail">
                <span {...s('hero.screen.available')} />
                <b>2,418.6 USDC</b>
              </div>
              <div className="hx-toast">
                <i />
                <span>
                  <b {...s('hero.screen.filled')} />
                  <em data-tmsg="" {...s('hero.screen.filledDetail')} />
                </span>
              </div>
            </div>
          </div>
        </div>
        <div className="hx-pos" aria-hidden="true">
          <div className="hx-ptabs">
            <span className="on" lang={s('hero.screen.positions').lang}>
              {s('hero.screen.positions').children}
              <i data-pc="">2</i>
            </span>
            <span {...s('hero.screen.openOrders')} />
            <em className="hx-ex" {...s('hero.screen.example')} />
          </div>
          <div className="hx-prow hx-phead">
            <span {...(positionsMarket ?? s('hero.screen.market'))} />
            <span className="c2" {...s('hero.screen.sizeLabel')} />
            <span className="c3" {...s('hero.screen.entry')} />
            <span {...s('hero.screen.mark')} />
            <span {...s('hero.screen.pnl')} />
          </div>
          <div className="hx-prow">
            <span>
              <b>ETH-USDT</b>
              <i className="hx-lg hx-sh" {...s('hero.screen.short10x')} />
            </span>
            <span className="c2">2.40 ETH</span>
            <span className="c3">3,412.6</span>
            <span>3,398.2</span>
            <span className="hx-up">+34.56 USDC</span>
          </div>
          <div className="hx-prow hx-new on" data-row="">
            <span>
              <b>BTC-USDT</b>
              <i className="hx-lg" {...s('hero.screen.long20x')} />
            </span>
            <span className="c2" data-rsize="">
              0.150 BTC
            </span>
            <span className="c3" data-rentry="">
              63,904.1
            </span>
            <span data-pmark="">64,218.4</span>
            <span className="hx-up" data-pnl="">
              +47.15 USDC
            </span>
          </div>
        </div>
      </div>
      <p className="hx-cap" aria-hidden="true">
        <span lang={s('hero.captionBrand').lang}>
          <i className="c1" />
          {s('hero.captionBrand').children}
        </span>
        <span lang={s('hero.captionEngine').lang}>
          <i className="c2" />
          {s('hero.captionEngine').children}
        </span>
      </p>
    </HeroExchange>
  )
}

/** The hero book's starting rows: price, size, cumulative depth. The engine rewrites them. */
const ASKS: [string, string, number][] = [
  ['64,221.0', '0.528', 0.846],
  ['64,220.5', '0.486', 0.676],
  ['64,220.0', '0.452', 0.519],
  ['64,219.5', '0.418', 0.374],
  ['64,219.0', '0.391', 0.24],
  ['64,218.5', '0.354', 0.114],
]
const BIDS: [string, string, number][] = [
  ['64,218.0', '0.372', 0.12],
  ['64,217.5', '0.403', 0.249],
  ['64,217.0', '0.436', 0.39],
  ['64,216.5', '0.471', 0.541],
  ['64,216.0', '0.508', 0.704],
  ['64,215.5', '0.546', 0.88],
]
