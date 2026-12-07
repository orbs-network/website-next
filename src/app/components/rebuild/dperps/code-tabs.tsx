'use client'

import { useId, type ReactNode } from 'react'
import { CopyButton, type CopyLabels } from '../copy-button'
import { useRovingTabs } from '../use-roving-tabs'
import { CODE_SAMPLES, sampleText, type CodeRun } from './dperps-model'

const TABS = [
  { id: 'rest', label: 'REST' },
  { id: 'ws', label: 'WebSocket' },
] as const

function Sample({ lines }: { lines: readonly CodeRun[][] }) {
  return (
    <pre>
      {lines.map((runs, i) => (
        <span key={i}>
          {i > 0 && '\n'}
          {runs.map(([cls, text], j) =>
            cls ? (
              <span key={j} className={cls}>
                {text}
              </span>
            ) : (
              text
            )
          )}
        </span>
      ))}
    </pre>
  )
}

/**
 * The Perps API sample (SPEC RB-06): REST and WebSocket tabs over an
 * illustrative snippet, with a copy button for the one showing.
 *
 * Tabs as on the home's agent terminal (`useRovingTabs`). The copy button
 * shares the tab bar but not the tab list: the list is `display: contents`, so
 * the bar lays out as the reference's single row while the button stays out of
 * the `tablist`, where only tabs may be. The reference's button raised a
 * page-wide toast; this one answers on itself and through a live region, as the
 * home's does.
 */
export function CodeTabs({
  labelledBy,
  copyLabels,
  codeLang,
  foot,
}: {
  /** The id of the section heading that names the tab list. */
  labelledBy: string
  copyLabels: CopyLabels
  /** `en` on a Korean or Japanese page: the tab names and samples are English (#103). */
  codeLang?: string
  /** The "Illustrative until confirmed." note and the docs link, rendered on the server. */
  foot: ReactNode
}) {
  const { selected, setSelected, buttonRef, onKeyDown } = useRovingTabs(TABS.length)
  const base = useId()

  return (
    <div className="code">
      <div className="code-tabs">
        <div className="code-tablist" role="tablist" aria-labelledby={labelledBy}>
          {TABS.map((tab, i) => (
            <button
              key={tab.id}
              ref={buttonRef(i)}
              id={`${base}-tab-${tab.id}`}
              className="code-tab"
              type="button"
              role="tab"
              aria-selected={i === selected}
              aria-controls={`${base}-panel-${tab.id}`}
              tabIndex={i === selected ? 0 : -1}
              lang={codeLang}
              onClick={() => setSelected(i)}
              onKeyDown={(event) => onKeyDown(event, i)}
            >
              {tab.label}
            </button>
          ))}
        </div>
        <span className="spacer" />
        <CopyButton
          text={sampleText(CODE_SAMPLES[TABS[selected].id])}
          labels={copyLabels}
          className="copy-btn"
          icon={false}
        />
      </div>
      {TABS.map((tab, i) => (
        <div
          key={tab.id}
          id={`${base}-panel-${tab.id}`}
          className={i === selected ? 'code-panel on' : 'code-panel'}
          role="tabpanel"
          aria-labelledby={`${base}-tab-${tab.id}`}
          hidden={i !== selected}
          lang={codeLang}
          // A scrolling sample with nothing focusable in it: the panel itself takes focus.
          tabIndex={0}
        >
          <Sample lines={CODE_SAMPLES[tab.id]} />
        </div>
      ))}
      <div className="foot">{foot}</div>
    </div>
  )
}
