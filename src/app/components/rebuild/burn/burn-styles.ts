/**
 * The burn tracker's stylesheet, injected into its shadow root (see
 * `burn-app.js`). Transcribed verbatim from the reference's `#bt-tpl` template
 * in `oip10-burn.html`, with three changes:
 *
 * - `--sans` takes the site's Montserrat from `--rb-sans` (set on <body> by the
 *   root shell, inherited through the shadow boundary): the face `next/font`
 *   self-hosts, with its metric-matched fallback, where the reference loaded
 *   Google Fonts. Korean takes it too, so the tracker's Hangul is the site's
 *   Pretendard like the header and footer around it, not the reference's
 *   system list (operator's call); Japanese keeps the reference's list, as the
 *   site self-hosts no Japanese face.
 * - The `:host` rules at the top carry the line breaking the reference's page
 *   sets on <body> for Korean and Japanese (`r19.css`, `r25ja.css`), which its
 *   shadow root inherited. This site's body does not set it.
 * - `.tbl tbody[hidden]`: the phone layout's `display: block` on every tbody
 *   would beat the `hidden` on the folded "Older burns" rows.
 *
 * A string rather than a `.css` import: a stylesheet imported by a component
 * lands in the document, and document styles do not reach into a shadow root.
 */
export const BURN_CSS = `
:host(:lang(ko)) {
  word-break: keep-all;
  overflow-wrap: break-word;
}
:host(:lang(ja)) {
  word-break: keep-all;
  overflow-wrap: anywhere;
  line-break: strict;
}
.bt-root {
  color-scheme: light;
  --bg:#f6f6f6;
  --sf:#fff;
  --fg:#121214;
  --fg2:#33333a;
  --mu:#59595a;
  --mu2:#6b6b75;
  --ln:#e2e2e2;
  --ln2:#c5c5c5;
  --ac:#3346f2;
  --acs:#ebedfc;
  --grad:linear-gradient(
      90deg,#da88de,#5e75e8,#80c6eb);
  --mono:ui-monospace,SFMono-Regular,Menlo,Consolas,"Liberation Mono",monospace;
  --sans:var(--rb-sans,"Montserrat",system-ui,-apple-system,"Segoe UI",Arial,sans-serif);
}
*,
*::before,
*::after {
  box-sizing: border-box;
}
.bt-root {
  margin: 0;
  font-family: var(--sans);
  font-size: 15px;
  line-height: 1.6;
  color: var(--fg);
  background: var(--bg);
  -webkit-font-smoothing: antialiased;
}
a {
  color: inherit;
}
p {
  margin: 0;
}
h1,
h2,
h3 {
  margin: 0;
  font-weight: 400;
  letter-spacing: -.03em;
  line-height: 1.1;
}
.wrap {
  max-width: 1180px;
  margin: 0 auto;
  padding: 0 32px;
}
.skip {
  position: absolute;
  left: -999px;
}
.skip:focus {
  left: 16px;
  top: 8px;
  background: #fff;
  padding: 8px;
  z-index: 9;
}
:focus-visible {
  outline: 2px solid var(--ac);
  outline-offset: 3px;
}
.top {
  background: rgba(246, 246, 246, .92);
  position: sticky;
  top: 0;
  z-index: 5;
  backdrop-filter: blur(6px);
}
.top-in {
  display: flex;
  align-items: center;
  gap: 18px;
  height: 68px;
}
.logo {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  text-decoration: none;
  font-weight: 500;
  letter-spacing: .32em;
  font-size: 18px;
}
.logo img {
  width: 30px;
  height: 29px;
}
.logo.sm {
  font-size: 13px;
  gap: 8px;
}
.logo.sm img {
  width: 20px;
  height: 19px;
}
.top-tag {
  border-left: 1px solid var(--ln2);
  padding-left: 18px;
  font-size: 11.5px;
  font-weight: 500;
  text-transform: uppercase;
  letter-spacing: .16em;
  color: var(--fg2);
}
.net {
  margin-left: auto;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-size: 11px;
  font-weight: 500;
  text-transform: uppercase;
  letter-spacing: .14em;
  color: var(--mu);
  border: 1px solid var(--ln);
  background: #fff;
  padding: 7px 11px;
}
.dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: var(--ln2);
}
.dot.ok {
  background: #1f9d6b;
}
.dot.bad {
  background: #c2410c;
}
.gline {
  height: 1px;
  background: var(--grad);
  opacity: .9;
}
.dots {
  background-image:
    radial-gradient(
      circle,
      rgba(18, 18, 20, .2) 1px,
      transparent 1.3px);
  background-size: 28px 28px;
}
.hero {
  position: relative;
  overflow: hidden;
  padding: 72px 0 60px;
  background: var(--bg);
}
.hero > .wrap {
  position: relative;
  z-index: 2;
}
#embers {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  z-index: 0;
  pointer-events: none;
}
.glow {
  display: none;
}
.hero .eyebrow.accent {
  color: var(--fg2);
  display: flex;
  align-items: center;
  gap: 10px;
}
.hero .stat {
  background: var(--sf);
}
.hero .note {
  border-left-color: #f59e0b;
}
.hero .bar span {
  background:
    linear-gradient(
      90deg,
      var(--ac),
      #f59e0b);
}
.hline {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  height: 1px;
  z-index: 1;
  background:
    linear-gradient(
      90deg,
      transparent,
      rgba(245, 158, 11, .55) 30%,
      rgba(255, 138, 61, .55) 70%,
      transparent);
}
#burned {
  background-image:
    linear-gradient(
      90deg,
      rgba(245, 158, 11, .0),
      rgba(245, 158, 11, .55),
      rgba(255, 138, 61, 0));
  background-size: 100% 2px;
  background-repeat: no-repeat;
  background-position: 0 100%;
  padding-bottom: 3px;
}
.eyebrow {
  font-size: 11.5px;
  font-weight: 500;
  text-transform: uppercase;
  letter-spacing: .16em;
  color: var(--fg2);
  margin-bottom: 16px;
}
.eyebrow.accent {
  color: var(--ac);
}
h1 {
  font-size: clamp(2.4rem, 1rem + 4vw, 4.2rem);
}
.sub {
  margin-top: 16px;
  font-size: clamp(1rem, .9rem + .4vw, 1.2rem);
  color: var(--fg2);
}
@media (min-width: 900px) {
  .sub {
    white-space: nowrap;
  }
}
.stats {
  display: grid;
  grid-template-columns: 1.5fr 1fr 1fr 1fr;
  gap: 16px;
  margin-top: 44px;
}
.stat {
  background: var(--sf);
  border: 1px solid var(--ln);
  padding: 22px 22px 20px;
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 0;
}
.stat-main {
  position: relative;
}
.stat-main::before {
  content: "";
  position: absolute;
  left: -1px;
  right: -1px;
  top: -1px;
  height: 3px;
  background: var(--grad);
}
.lbl {
  font-size: 11px;
  font-weight: 500;
  text-transform: uppercase;
  letter-spacing: .15em;
  color: var(--mu);
}
.val {
  font-size: clamp(1.5rem, 1rem + 1.2vw, 2.1rem);
  letter-spacing: -.03em;
  line-height: 1.15;
  font-variant-numeric: tabular-nums;
  overflow-wrap: anywhere;
}
.val .num {
  white-space: nowrap;
}
.val small {
  font-size: .45em;
  letter-spacing: .14em;
  color: var(--mu);
  font-weight: 500;
}
.stat-main .val {
  font-size: clamp(1.8rem, 1rem + 2vw, 2.8rem);
}
.val {
  position: relative;
}
.num[tabindex] {
  cursor: help;
  border-radius: 2px;
  outline-offset: 3px;
  text-decoration: underline dotted;
  text-decoration-thickness: 1px;
  text-underline-offset: .18em;
  text-decoration-color: var(--mu2);
}
.tipbox {
  position: absolute;
  left: 0;
  bottom: calc(100% + 6px);
  z-index: 5;
  padding: 6px 9px;
  border-radius: 4px;
  background: var(--fg);
  color: var(--sf);
  font-size: 12px;
  font-weight: 500;
  letter-spacing: 0;
  line-height: 1.3;
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
  box-shadow: 0 6px 18px rgba(0, 0, 0, .18);
  opacity: 0;
  visibility: hidden;
  transform: translateY(3px);
  transition:
    opacity .12s,
    transform .12s,
    visibility .12s;
}
.tipbox[hidden] {
  display: none;
}
.tipbox::after {
  content: "";
  position: absolute;
  left: 0;
  right: 0;
  top: 100%;
  height: 6px;
}
.num:focus-visible ~ .tipbox,
.val.open .tipbox {
  opacity: 1;
  visibility: visible;
  transform: none;
}
@media (hover: hover) {
  .val:hover .tipbox {
    opacity: 1;
    visibility: visible;
    transform: none;
  }
}
.val.esc .tipbox {
  opacity: 0;
  visibility: hidden;
}
@media (prefers-reduced-motion: reduce) {
  .tipbox {
    transition: none;
  }
}
.sr {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}
.hint {
  font-size: 12px;
  font-weight: 400;
  color: var(--mu2);
  line-height: 1.5;
  text-transform: none;
  letter-spacing: 0;
}
.bar {
  height: 4px;
  background: var(--ln);
  margin-top: 10px;
}
.bar span {
  display: block;
  height: 100%;
  width: 0;
  background: var(--ac);
}
.note {
  margin-top: 16px;
  background: var(--sf);
  border: 1px solid var(--ln);
  border-left: 3px solid var(--ac);
  padding: 14px 18px;
  font-size: 14px;
  color: var(--fg2);
}
.sec {
  padding: 72px 0;
  border-bottom: 1px solid var(--ln);
}
.sec.alt {
  background: #fff;
}
.head {
  display: flex;
  justify-content: space-between;
  align-items: flex-end;
  gap: 16px;
  margin-bottom: 32px;
  flex-wrap: wrap;
}
h2 {
  font-size: clamp(1.7rem, 1rem + 1.8vw, 2.5rem);
}
h3 {
  font-size: 1.15rem;
  letter-spacing: -.01em;
  font-weight: 500;
}
.meta {
  font-size: 12px;
  font-weight: 500;
  text-transform: uppercase;
  letter-spacing: .12em;
  color: var(--mu);
}
.fine {
  font-size: 12px;
  font-weight: 400;
  color: var(--mu2);
  line-height: 1.55;
  margin-top: 14px;
}
.tag {
  font-family: var(--mono);
  font-size: 12px;
  padding: 2px 7px;
  border: 1px dashed;
  display: inline-block;
  line-height: 1.4;
}
.tag.ph {
  background: #f1ecfb;
  color: #4b3a7a;
  border-color: #8165c7;
}
.tablewrap {
  background: var(--sf);
  border: 1px solid var(--ln);
  overflow-x: auto;
}
.tbl {
  width: 100%;
  border-collapse: collapse;
  font-size: 14px;
}
.tbl th {
  text-align: left;
  font-size: 11px;
  font-weight: 500;
  text-transform: uppercase;
  letter-spacing: .14em;
  color: var(--mu);
  padding: 14px 18px;
  border-bottom: 1px solid var(--ln);
  white-space: nowrap;
}
.tbl td {
  padding: 14px 18px;
  border-bottom: 1px solid var(--ln);
  font-variant-numeric: tabular-nums;
}
.tbl tr:last-child td {
  border-bottom: 0;
}
.tbl td.empty {
  text-align: center;
  padding: 44px 18px;
  color: var(--fg2);
}
.price-grid {
  display: grid;
  grid-template-columns: minmax(0, 5fr) minmax(0, 7fr);
  gap: 16px;
}
.pcard,
.chart {
  background: var(--bg);
  border: 1px solid var(--ln);
  padding: 22px;
  margin: 0;
}
.kv {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  padding: 12px 0;
  border-bottom: 1px solid var(--ln);
  font-size: 14px;
  color: var(--fg2);
}
.kv:first-child {
  padding-top: 0;
}
.kv b {
  font-weight: 500;
  color: var(--fg);
  font-variant-numeric: tabular-nums;
  text-align: right;
}
#chart {
  position: relative;
  height: 240px;
}
#chart svg {
  width: 100%;
  height: 100%;
  display: block;
}
.cx {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 4px;
  height: 12px;
  pointer-events: none;
}
.ct {
  position: absolute;
  bottom: 0;
  font-size: 11px;
  line-height: 1;
  color: var(--mu);
  white-space: nowrap;
}
figcaption {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 12px;
  font-weight: 400;
  color: var(--mu2);
  margin-top: 10px;
}
.lg {
  display: inline-block;
  width: 18px;
  height: 0;
  border-top: 2px solid var(--ac);
}
.lg.avg {
  border-top: 2px dashed #da88de;
  margin-left: 12px;
}
.steps {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 16px;
}
.steps li {
  background: var(--sf);
  border: 1px solid var(--ln);
  padding: 24px 22px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.n {
  font-family: var(--mono);
  font-size: 12px;
  color: var(--ac);
  border: 1px solid var(--acs);
  background: var(--acs);
  align-self: flex-start;
  padding: 3px 8px;
}
.steps p {
  font-size: 12.5px;
  font-weight: 400;
  color: var(--mu2);
  line-height: 1.55;
}
.meth {
  display: grid;
  grid-template-columns: minmax(0, 7fr) minmax(0, 5fr);
  gap: 32px;
  align-items: start;
}
.mlist {
  margin: 0;
  padding: 0;
  list-style: none;
  counter-reset: m;
}
.mlist li {
  counter-increment: m;
  position: relative;
  padding: 14px 0 14px 44px;
  border-bottom: 1px solid var(--ln);
  font-size: 14.5px;
  color: var(--fg2);
}
.mlist li:first-child {
  padding-top: 0;
}
.mlist li:first-child::before {
  top: 0;
}
.mlist li::before {
  content: counter(m, decimal-leading-zero);
  position: absolute;
  left: 0;
  top: 14px;
  font-family: var(--mono);
  font-size: 12px;
  color: var(--ac);
}
.mlist b {
  color: var(--fg);
  font-weight: 600;
}
.flow {
  background: var(--bg);
  border: 1px solid var(--ln);
  padding: 22px;
  position: sticky;
  top: 90px;
}
.flow .lbl {
  margin-bottom: 14px;
}
.fhead {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  margin-bottom: 14px;
}
.flow .fhead .lbl {
  margin: 0;
}
.fstep {
  font-family: var(--mono);
  font-size: 11.5px;
  color: var(--ac);
}
.fl {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  grid-auto-rows: 1fr;
}
.fbox {
  display: grid;
  grid-template-columns: 22px minmax(0, 1fr);
  column-gap: 14px;
  align-items: baseline;
  padding: 12px 0 14px;
  border-top: 1px solid #d4d5da;
  font-size: 13.5px;
  line-height: 1.45;
  color: var(--fg2);
  transition:
    border-color .5s,
    box-shadow .5s;
}
.fbox i {
  font-style: normal;
  font-family: var(--mono);
  font-size: 12px;
  font-weight: 500;
  letter-spacing: .04em;
  color: var(--ac);
  transition: color .5s;
}
.flow.anim .fbox i {
  color: #6b6f7a;
}
.flow.anim .fbox.done,
.flow.anim .fbox.cur {
  border-top-color: var(--ac);
}
.flow.anim .fbox.cur {
  box-shadow: inset 0 1px 0 var(--ac);
  color: var(--fg);
}
.flow.anim .fbox.done i,
.flow.anim .fbox.cur i {
  color: var(--ac);
}
.src {
  margin-top: 28px;
  font-size: 12px;
  font-weight: 400;
  color: var(--mu2);
  line-height: 1.55;
}
.ctl {
  margin: 0;
  background: var(--sf);
  border: 1px solid var(--ln);
}
.crow {
  display: grid;
  grid-template-columns: 180px minmax(0, 1fr);
  align-items: center;
  gap: 16px;
  padding: 12px 20px;
  border-bottom: 1px solid var(--ln);
}
.crow:last-child {
  border-bottom: 0;
}
.crow dt {
  font-size: 11.5px;
  font-weight: 500;
  text-transform: uppercase;
  letter-spacing: .14em;
  color: var(--fg2);
}
.crow dd {
  margin: 0;
  display: flex;
  align-items: center;
  gap: 12px;
  min-width: 0;
}
.addr {
  display: flex;
  min-width: 0;
  font-family: var(--mono);
  font-size: 13px;
  color: var(--fg);
  text-decoration: none;
  flex: 1;
}
.addr:hover {
  color: var(--ac);
}
.a-h {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  min-width: 0;
}
.a-t {
  flex: none;
}
.copy {
  flex: none;
  font: 500 10.5px var(--sans);
  letter-spacing: .12em;
  text-transform: uppercase;
  background: var(--bg);
  border: 1px solid var(--ln);
  color: var(--fg2);
  padding: 5px 9px;
  cursor: pointer;
  min-width: 68px;
  min-height: 44px;
}
.copy:hover {
  border-color: var(--ac);
  color: var(--ac);
}
code {
  font-family: var(--mono);
  font-size: 12.5px;
  overflow-wrap: anywhere;
  display: block;
  margin-top: 8px;
  color: var(--fg);
}
.xl {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  color: var(--ac);
  text-decoration: underline;
  text-decoration-color: rgba(51, 70, 242, .35);
  text-underline-offset: 3px;
  font-weight: 500;
}
.xl:hover {
  text-decoration-color: var(--ac);
}
.ext {
  width: 11px;
  height: 11px;
  flex: none;
}
.res {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 12px;
}
.res .xl {
  display: flex;
  justify-content: space-between;
  width: 100%;
  height: 100%;
  padding: 18px 20px;
  background: var(--bg);
  border: 1px solid var(--ln);
  text-decoration: none;
  font-size: 12px;
  letter-spacing: .12em;
  text-transform: uppercase;
  color: var(--fg);
}
.res .xl .ext {
  color: var(--ac);
}
.res .xl:hover {
  border-color: var(--ac);
  color: var(--ac);
}
.foot {
  padding: 28px 0 40px;
}
.foot-in {
  display: flex;
  justify-content: space-between;
  gap: 16px;
  flex-wrap: wrap;
  font-size: 12.5px;
  color: var(--mu);
  align-items: center;
}
@media (max-width: 1000px) {
  .stats {
    grid-template-columns: 1fr 1fr;
  }
  .steps {
    grid-template-columns: 1fr 1fr;
  }
  .meth,
  .price-grid {
    grid-template-columns: 1fr;
  }
  .flow {
    position: static;
  }
  .res {
    grid-template-columns: 1fr 1fr;
  }
}
@media (max-width: 640px) {
  .wrap {
    padding: 0 24px;
  }
  .top-in {
    gap: 10px;
    height: 60px;
  }
  .top-tag {
    padding-left: 10px;
    font-size: 10px;
    letter-spacing: .12em;
  }
  .net .nl-x {
    display: none;
  }
  .net {
    padding: 6px 8px;
    gap: 6px;
    font-size: 10px;
    letter-spacing: .1em;
  }
  .logo {
    font-size: 15px;
    letter-spacing: .26em;
  }
  .logo img {
    width: 24px;
    height: 23px;
  }
  .hero {
    padding: 40px 0;
  }
  .stats,
  .steps,
  .res {
    grid-template-columns: 1fr;
  }
  .crow {
    grid-template-columns: 1fr;
    gap: 4px;
    padding: 12px 16px;
  }
  .hero {
    padding: 44px 0;
  }
  .glow {
    width: 100%;
    height: 220px;
  }
  .sec {
    padding: 52px 0;
  }
  .tbl thead {
    display: none;
  }
  .tbl,
  .tbl tbody,
  .tbl tr,
  .tbl td {
    display: block;
    width: 100%;
  }
  .tbl tr {
    border-bottom: 1px solid var(--ln);
    padding: 8px 0;
  }
  .tbl td {
    border: 0;
    padding: 5px 16px;
    display: flex;
    justify-content: space-between;
    gap: 12px;
  }
  .tbl td::before {
    content: attr(data-l);
    font-size: 11px;
    text-transform: uppercase;
    letter-spacing: .12em;
    color: var(--mu);
  }
  .tbl td.empty {
    display: block;
    padding: 32px 16px;
  }
  .tbl td.empty::before {
    content: none;
  }
  .r {
    text-align: right;
  }
  #chart {
    height: 200px;
  }
}
@media (prefers-reduced-motion: reduce) {
  .glow {
    animation: none;
  }
  .fbox,
  .fbox i {
    transition: none;
  }
}
@media (max-width: 640px) {
  .sub {
    white-space: normal;
    font-size: clamp(12.5px, 3.65vw, 15px);
  }
}
@media (prefers-reduced-motion: reduce) {
  #morebtn::after {
    transition: none;
  }
}
@media (min-width: 1001px) {
  .fl {
    grid-auto-rows: minmax(76px, auto);
  }
  .mlist {
    margin-top: 50px;
  }
  .mlist li,
  .mlist li:first-child {
    box-sizing: border-box;
    height: 76px;
    display: flex;
    align-items: center;
    padding: 0 0 0 44px;
  }
  .mlist li::before,
  .mlist li:first-child::before {
    top: 50%;
    transform: translateY(-50%);
  }
}
[data-theme=dark] {
  color-scheme: dark;
  --bg:#0b0b0e;
  --sf:#14141a;
  --fg:#f2f2f4;
  --fg2:#c9c9d2;
  --mu:#9a9aa6;
  --mu2:#a3a3ae;
  --ln:#26262e;
  --ln2:#3a3a45;
  --ac:#6b7bff;
  --acs:rgba(107,123,255,.14);
}
[data-theme=dark] ::selection {
  background: rgba(107, 123, 255, .35);
  color: #f2f2f4;
}
[data-theme=dark] .skip:focus {
  background: var(--sf);
  color: var(--fg);
}
[data-theme=dark] .top {
  background: rgba(11, 11, 14, .92);
}
[data-theme=dark] .net,
[data-theme=dark] .thm {
  background: var(--sf);
}
[data-theme=dark] .dots {
  background-image:
    radial-gradient(
      circle,
      rgba(242, 242, 244, .12) 1px,
      transparent 1.3px);
}
[data-theme=dark] .sec.alt {
  background: var(--sf);
}
[data-theme=dark] .tag.ph {
  background: rgba(129, 101, 199, .18);
  color: #cdbdf7;
  border-color: #9a82dc;
}
[data-theme=dark] .n {
  color: #9aa5ff;
}
[data-theme=dark] .fbox {
  border-top-color: #3a3a44;
}
[data-theme=dark] .fbox i {
  color: #8e9bff;
}
[data-theme=dark] .flow.anim .fbox i {
  color: #8a8a96;
}
[data-theme=dark] .flow.anim :is(.fbox.cur, .fbox.done) {
  border-top-color: #8e9bff;
}
[data-theme=dark] .flow.anim .fbox.cur {
  box-shadow: inset 0 1px 0 #8e9bff;
}
[data-theme=dark] .flow.anim :is(.fbox.cur, .fbox.done) i {
  color: #8e9bff;
}
[data-theme=dark] .xl {
  text-decoration-color: rgba(107, 123, 255, .5);
}
[data-theme=dark] .tbl tbody tr:hover td {
  background: rgba(242, 242, 244, .03);
}
[data-theme=dark] #chart .cg {
  stroke: var(--ln);
}
[data-theme=dark] #chart .cp {
  stroke: var(--ac);
}
.thm {
  flex: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  margin-left: -8px;
  padding: 0;
  border: 1px solid var(--ln);
  background: #fff;
  color: var(--mu);
  cursor: pointer;
  font: inherit;
}
.thm:hover {
  color: var(--fg);
  border-color: var(--ln2);
}
.thm svg {
  width: 16px;
  height: 16px;
  display: block;
}
.thm .i-sun,
[data-theme=dark] .thm .i-moon {
  display: none;
}
[data-theme=dark] .thm .i-sun {
  display: block;
}
@media (max-width: 640px) {
  .thm {
    margin-left: -4px;
    width: 40px;
    height: 40px;
  }
}
@media (max-width: 359px) {
  .top-in {
    gap: 7px;
  }
  .thm {
    width: 36px;
    height: 36px;
    margin-left: -1px;
  }
  .logo {
    letter-spacing: .2em;
    gap: 8px;
  }
  .top-tag {
    padding-left: 7px;
    letter-spacing: .06em;
  }
  .net {
    padding: 6px;
    gap: 5px;
    letter-spacing: .05em;
  }
}
.lng {
  position: relative;
  flex: none;
  display: inline-flex;
  margin-left: -8px;
  color: var(--mu);
}
.lng select {
  -webkit-appearance: none;
  appearance: none;
  height: 36px;
  margin: 0;
  padding: 0 25px 0 11px;
  border: 1px solid var(--ln);
  border-radius: 0;
  background: #fff;
  color: var(--mu);
  font: 500 11px/1 var(--sans);
  letter-spacing: .12em;
  text-transform: uppercase;
  cursor: pointer;
}
.lng select:hover {
  color: var(--fg);
  border-color: var(--ln2);
}
.lng option {
  text-transform: none;
  background: var(--sf);
  color: var(--fg);
}
.lng::after {
  content: "";
  position: absolute;
  right: 11px;
  top: 50%;
  width: 5px;
  height: 5px;
  margin-top: -4px;
  border-right: 1.4px solid currentColor;
  border-bottom: 1.4px solid currentColor;
  transform: rotate(45deg);
  pointer-events: none;
}
[data-theme=dark] .lng select {
  background: var(--sf);
}
@media (max-width: 640px) {
  .lng {
    margin-left: -4px;
  }
  .lng select {
    height: 40px;
    padding: 0 21px 0 8px;
    font-size: 10px;
    letter-spacing: .08em;
  }
  .lng::after {
    right: 8px;
  }
}
@media (max-width: 359px) {
  .lng {
    margin-left: -1px;
  }
  .lng select {
    height: 36px;
    padding: 0 17px 0 6px;
    letter-spacing: .04em;
  }
  .lng::after {
    right: 6px;
  }
}
.bt-root:lang(ko) {
  --sans:var(--rb-sans,"Montserrat","Apple SD Gothic Neo","Malgun Gothic","Noto Sans KR","Noto Sans CJK KR",system-ui,sans-serif);
}
.bt-root:lang(ja) {
  --sans:"Montserrat","Hiragino Sans","Hiragino Kaku Gothic ProN","Yu Gothic","YuGothic","Meiryo","Noto Sans JP","Noto Sans CJK JP",system-ui,sans-serif;
}
.bt-root:lang(ko) {
  word-break: keep-all;
  overflow-wrap: anywhere;
}
.bt-root:lang(ja) {
  line-break: strict;
  overflow-wrap: anywhere;
}
.bt-root:lang(ja) h1 {
  word-break: keep-all;
}
.bt-root:lang(ko) :is(.lbl, .top-tag, .meta, .tbl th, .crow dt, .res .xl, .copy),
.bt-root:lang(ja) :is(.lbl, .top-tag, .meta, .tbl th, .crow dt, .res .xl, .copy) {
  letter-spacing: .04em;
}
.bt-root:lang(ko) .tbl td::before,
.bt-root:lang(ja) .tbl td::before {
  letter-spacing: .04em;
}
.top-in > .logo,
.top-in > .net {
  flex: none;
}
@media (max-width: 460px) {
  .top-tag {
    display: none;
  }
}
@media (max-width: 480px) {
  .bt-root:lang(ja) .top-tag {
    display: none;
  }
}
@media (max-width: 760px) {
  .bt-root:lang(ja) .net .nl-x {
    display: none;
  }
}
:lang(ko) .top-tag,
:lang(ko) .net,
:lang(ko) .eyebrow,
:lang(ko) .lbl,
:lang(ko) .val small,
:lang(ja) .top-tag,
:lang(ja) .net,
:lang(ja) .eyebrow,
:lang(ja) .lbl,
:lang(ja) .val small {
  letter-spacing: normal;
}
.steps .n {
  border: 0;
  background: none;
  padding: 0;
  color: var(--ac);
}
.bt-root[data-theme=dark] .steps .n {
  color: #8e9bff;
}
@media (max-width: 600px) {
  .sec .head {
    justify-content: center;
    text-align: center;
  }
  .sec .head > div {
    width: 100%;
  }
}
:host {
  display: block;
}
.bt-root {
  min-height: 40vh;
}
.bt-root[data-theme=dark] {
  --bg:#111114;
}
[data-theme=dark] .top {
  background: rgba(17, 17, 20, .92);
}
.flow {
  top: calc(var(--nav-h,64px) + 24px);
}
.bt-chain {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 4px 10px;
  margin: 0;
}
.bt-chain .net {
  margin: 0;
  padding: 0;
  border: 0;
  background: none;
  font: inherit;
  letter-spacing: inherit;
  color: inherit;
  gap: 8px;
}
[data-theme=dark] .bt-chain .net {
  background: none;
}
.bt-chain .net .nl-x,
.bt-root:lang(ja) .bt-chain .net .nl-x {
  display: inline;
}
.bt-chain .bt-sep {
  color: var(--mu2);
}
.tbl tbody[hidden] {
  display: none;
}
.tbl #more td {
  padding: 0;
  border-top: 1px solid var(--ln);
}
.tbl #older tr:first-child td {
  border-top: 1px solid var(--ln);
}
#morebtn {
  display: block;
  position: relative;
  width: 100%;
  margin: 0;
  padding: 22px 44px 22px 18px;
  border: 0;
  background: none;
  font: 400 1.1rem/1.4 var(--sans);
  letter-spacing: -.01em;
  color: var(--fg);
  text-align: left;
  cursor: pointer;
}
#morebtn::after {
  content: "+";
  position: absolute;
  right: 18px;
  top: 50%;
  margin-top: -14px;
  font-size: 26px;
  font-weight: 300;
  line-height: 1;
  color: var(--ac);
  transition: transform .2s;
}
#morebtn[aria-expanded=true]::after {
  transform: rotate(45deg);
}
#morebtn:hover {
  color: var(--ac);
}
#morebtn:focus-visible {
  outline-offset: -4px;
}
@media (max-width: 640px) {
  .tbl #more tr {
    padding: 0;
  }
  .tbl #more td {
    display: block;
    padding: 0;
    border-top: 0;
  }
  .tbl #more td::before {
    content: none;
  }
  .tbl #older tr:first-child td {
    border-top: 0;
  }
  #morebtn {
    padding: 22px 44px 22px 16px;
  }
  #morebtn::after {
    right: 16px;
  }
}
/*
  Loading and unavailable states (16 Dec design QA), from the root's
  data-chain and data-price (burn-markup.ts). A figure keeps its line height
  in every state, so a card is as tall loading or unavailable as with data.
*/
.stat .val {
  min-height: calc(clamp(1.5rem, 1rem + 1.2vw, 2.1rem) * 1.15);
}
.stat-main .val {
  min-height: calc(clamp(1.8rem, 1rem + 2vw, 2.8rem) * 1.15);
}
.bt-root[data-chain=loading] .stat .val,
.bt-root[data-price=loading] .kv b {
  color: transparent;
}
.bt-root[data-chain=loading] .stat .val small,
.bt-root[data-chain=loading] #burned {
  visibility: hidden;
}
.bt-root[data-chain=loading] .stat .val::after,
.bt-root[data-price=loading] .kv b::after,
.bt-root[data-price=loading] #chart::after {
  content: "";
  position: absolute;
  left: 0;
  top: 50%;
  height: .62em;
  width: 3.6em;
  margin-top: -.31em;
  background: var(--ln2);
  opacity: .7;
}
.bt-root[data-chain=loading] .stat-main .val::after {
  width: 4.6em;
}
.bt-root[data-chain=loading] #count::after {
  width: 1.2em;
}
.bt-root[data-price=loading] .kv b {
  position: relative;
  min-width: 4.5em;
}
.bt-root[data-price=loading] .kv b::after {
  left: auto;
  right: 0;
  height: .8em;
  margin-top: -.4em;
  width: 4.5em;
}
.bt-root[data-price=loading] #chart::after {
  inset: 8px 8px 22px;
  width: auto;
  height: auto;
  margin: 0;
  background: var(--ln);
  opacity: .6;
}
@keyframes bt-wait {
  50% {
    opacity: .4;
  }
}
@media (prefers-reduced-motion: no-preference) {
  .bt-root[data-chain=loading] .stat .val::after,
  .bt-root[data-price=loading] .kv b::after {
    animation: bt-wait 1.6s ease-in-out 8;
  }
}
.bt-root[data-chain=error] .stat .val {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 15px;
  font-weight: 500;
  letter-spacing: 0;
  color: var(--mu);
}
.bt-root[data-chain=error] .stat .val::before {
  content: "";
  flex: none;
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: #c2410c;
}
.bt-root[data-chain=error] .stat .val small,
.bt-root[data-chain=error] .stat .tipbox {
  display: none;
}
.bt-root[data-chain=error] #burned {
  background: none;
  padding-bottom: 0;
}
.cna {
  display: none;
}
.bt-root:is([data-price=none], [data-price=error]) .price-grid {
  grid-template-columns: minmax(0, 1fr);
}
.bt-root:is([data-price=none], [data-price=error]) .chart {
  padding: 14px 22px;
}
.bt-root:is([data-price=none], [data-price=error]) #chart,
.bt-root:is([data-price=none], [data-price=error]) figcaption {
  display: none;
}
.bt-root:is([data-price=none], [data-price=error]) .cna {
  display: flex;
  align-items: center;
  gap: 10px;
  margin: 0;
  font-size: 14px;
  color: var(--fg2);
}
.cna svg {
  flex: none;
  width: 16px;
  height: 16px;
  color: var(--mu);
}
.bt-root[data-price=error] .kv:not(:first-child) {
  display: none;
}
.bt-root[data-price=error] .kv:first-child {
  padding-top: 0;
}
`
