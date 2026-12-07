'use client'

import { useId, type ReactNode } from 'react'
import { useRovingTabs } from '../use-roving-tabs'

/**
 * The coding-agents terminal (SPEC RB-05): one tab per agent, each panel a
 * setup snippet and a sample run.
 *
 * WAI-ARIA tabs with automatic activation: the panels are already rendered,
 * so selecting on focus costs nothing. Only the selected tab is in the tab
 * order (roving tabindex); Arrow Left/Right move and wrap, Home and End jump.
 * The reference switched on click only, with every tab a tab stop.
 *
 * The panels are server-rendered nodes passed in, so the snippets and the
 * catalog stay on the server; this only decides which one shows.
 */

export type AgentTab = {
  id: string
  label: ReactNode
  /** Set when the label's language differs from the page's (#103). */
  lang?: string
  panel: ReactNode
}

export function AgentTabs({
  label,
  labelLang,
  locale,
  tabs,
}: {
  label: string
  labelLang?: string
  /** The page's language: each tab states its own, so the list's `lang` (for its label) cannot leak onto them. */
  locale: string
  tabs: AgentTab[]
}) {
  const { selected, setSelected, buttonRef, onKeyDown } = useRovingTabs(tabs.length)
  const base = useId()

  return (
    <div className="terminal agent-term">
      <div className="tb">
        <i />
        <i />
        <i />
        <div className="agent-tabs" role="tablist" aria-label={label} lang={labelLang}>
          {tabs.map((tab, i) => (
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
              lang={tab.lang ?? locale}
              onClick={() => setSelected(i)}
              onKeyDown={(event) => onKeyDown(event, i)}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>
      {tabs.map((tab, i) => (
        <div
          key={tab.id}
          id={`${base}-panel-${tab.id}`}
          className={i === selected ? 'code-panel on' : 'code-panel'}
          role="tabpanel"
          aria-labelledby={`${base}-tab-${tab.id}`}
          hidden={i !== selected}
        >
          {tab.panel}
        </div>
      ))}
    </div>
  )
}
