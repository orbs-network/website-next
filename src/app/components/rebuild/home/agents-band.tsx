import type { ReactNode } from 'react'
import { DOCS_ORIGIN, docsUrl } from '@/app/lib/site'
import type { Locale } from '@/i18n/locales'
import { textLang } from '@/i18n/script'
import { CopyButton, type CopyLabels } from '../copy-button'
import { AgentTabs, type AgentTab } from './agent-tabs'
import { HOME_DOCS } from './home-model'

const EXTERNAL = { target: '_blank', rel: 'noopener' } as const

/**
 * Code text with a line-break opportunity after each path `/` (not the `//`
 * of a scheme), so a narrow screen wraps an address between its segments.
 * Without one the block's `overflow-wrap: anywhere` was the only way to fit,
 * and it split words: `api.m` / `d` at 320px. It is still the net for a
 * segment wider than the line.
 */
export function breakAfterSlashes(text: string): ReactNode[] {
  return text.split(/(?<=[\w.-]\/)(?=[^/\s])/).flatMap((part, i) => (i === 0 ? [part] : [<wbr key={i} />, part]))
}

/** Props for an element holding one catalog string: the words and their language. */
type Props = { lang?: 'en'; children: ReactNode }

/**
 * The "Point your coding agent at the docs" band (SPEC RB-05), between the
 * dSPOT section and the network band, as in the reference.
 *
 * The snippets are code and stay in English on every locale, as the
 * reference's do; the catalog has the words around them. Every docs address
 * goes through `docsUrl`/`DOCS_ORIGIN`, so the launch switch to the final docs
 * host changes these too.
 */
export function AgentsBand({
  locale,
  s,
  text,
  copyLabels,
}: {
  locale: Locale
  s: (key: string) => Props
  text: (key: string) => string
  copyLabels: CopyLabels
}) {
  const llms = docsUrl(HOME_DOCS.llms)
  const apiMd = docsUrl(HOME_DOCS.perpsApiMd)
  const host = new URL(DOCS_ORIGIN).host
  const en = (value: string) => textLang(value, locale)

  /** A file header: its name, what it is, and the button that copies what follows. */
  const file = (name: string, note: Props | string, copyText: string) => (
    <div className="ag-file">
      <span lang={en(name)}>{name}</span>
      {typeof note === 'string' ? <em lang={en(note)}>{note}</em> : <em {...note} />}
      <CopyButton text={copyText} labels={copyLabels} />
    </div>
  )

  const claudeSetup = `## Orbs Perps API\nRead ${llms} before trading code.\nPerps API reference: ${apiMd}`
  const claudePrompt = 'Build an order ticket for my perps exchange on the Orbs Perps API.'
  const codexSetup = `## Orbs\nTrading features use the Orbs Perps API.\nStart from ${llms} and\n${apiMd}`
  const codexPrompt = 'codex "Add a positions table to my perps exchange with the Orbs Perps API. Follow AGENTS.md."'
  const cursorSetup = `---\ndescription: Orbs Perps API trading code\nalwaysApply: false\n---\nRead ${llms} first.`
  const cursorPrompt = '@Docs Orbs Build an order ticket for my perps exchange on the Perps API.'
  const anySetup = `Read ${llms}, then build\na perps order ticket on the Orbs Perps API.\nEvery docs page also works as .md`
  const anyPrompt = `curl ${llms}`

  /** Code is English whatever the page; `lang` says so on the Korean and Japanese pages. */
  const code = en('code')

  const tabs: AgentTab[] = [
    {
      id: 'claude',
      label: 'Claude Code',
      lang: en('Claude Code'),
      panel: (
        <>
          {file('CLAUDE.md', s('agents.claude.memory'), claudeSetup)}
          <pre className="ag-setup" lang={code}>
            <span className="tk-c">## Orbs Perps API</span>
            {breakAfterSlashes(`\nRead ${llms} before trading code.\nPerps API reference: ${apiMd}`)}
          </pre>
          {file('terminal', 'claude', claudePrompt)}
          <pre lang={code}>
            <span className="pr">&gt;</span>
            {' Build an order ticket for my perps exchange\n  on the Orbs Perps API.\n\n'}
            <span className="dim">&#9679; Reading CLAUDE.md</span>
            {'\n'}
            <span className="dim">&#9679; Fetching {breakAfterSlashes(`${host}/llms.txt, /dperps/api.md`)}</span>
            {'\n'}
            <span className="dim">&#9679; Editing src/trade/PerpsTicket.tsx</span>
            {'\n'}
            <span className="ok">&#10003; Order ticket ready for review</span>
          </pre>
          <p className="ag-note" {...s('agents.claude.skill')} />
        </>
      ),
    },
    {
      id: 'codex',
      label: 'Codex',
      lang: en('Codex'),
      panel: (
        <>
          {file('AGENTS.md', s('agents.codex.memory'), codexSetup)}
          <pre className="ag-setup" lang={code}>
            <span className="tk-c">## Orbs</span>
            {breakAfterSlashes(`\nTrading features use the Orbs Perps API.\nStart from ${llms} and\n${apiMd}`)}
          </pre>
          {file('terminal', 'codex CLI', codexPrompt)}
          <pre lang={code}>
            <span className="pr">$</span>
            {' codex "Add a positions table to my perps\n  exchange with the Orbs Perps API. Follow AGENTS.md."\n\n'}
            <span className="dim">&#9679; Read AGENTS.md</span>
            {'\n'}
            <span className="dim">&#9679; Fetched {breakAfterSlashes(`${host}/dperps/api.md`)}</span>
            {'\n'}
            <span className="dim">&#9679; Edited src/trade/Positions.tsx</span>
            {'\n'}
            <span className="ok">&#10003; Diff ready for review</span>
          </pre>
          <p className="ag-note" {...s('agents.codex.note')} />
        </>
      ),
    },
    {
      id: 'cursor',
      label: 'Cursor',
      lang: en('Cursor'),
      panel: (
        <>
          {file('.cursor/rules/orbs.mdc', s('agents.cursor.rule'), cursorSetup)}
          <pre className="ag-setup" lang={code}>
            {breakAfterSlashes(cursorSetup)}
          </pre>
          <div className="ag-file">
            <span {...s('agents.cursor.chat')} />
            <em {...s('agents.cursor.chatNote')} />
            <CopyButton text={cursorPrompt} labels={copyLabels} />
          </div>
          <pre lang={code}>
            <span className="pr">@Docs Orbs</span>
            {' Build an order ticket for my\n  perps exchange on the Perps API.\n\n'}
            <span className="dim">&#9679; Using rule orbs.mdc</span>
            {'\n'}
            <span className="dim">&#9679; Searching docs: Orbs, dperps/api</span>
            {'\n'}
            <span className="ok">&#10003; 2 files changed, review the diff</span>
          </pre>
        </>
      ),
    },
    {
      id: 'any',
      label: text('agents.tabAny'),
      lang: s('agents.tabAny').lang,
      panel: (
        <>
          {file('prompt', s('agents.any.prompt'), anySetup)}
          <pre className="ag-setup" lang={code}>
            {breakAfterSlashes(anySetup)}
          </pre>
          {file('terminal', s('agents.any.terminal'), anyPrompt)}
          <pre lang={code}>
            <span className="pr">$</span>
            {breakAfterSlashes(` ${anyPrompt}\n\n`)}
            <span className="dim"># Orbs</span>
            {'\n'}
            <span className="dim">&gt; Orbs is trading infrastructure for onchain finance.</span>
            {'\n'}
            <span className="dim">&gt; With dPERPS, anyone can launch their own perps</span>
            {'\n'}
            <span className="dim">&gt; exchange under their own brand.</span>
          </pre>
        </>
      ),
    },
  ]

  const chipsLabel = text('agents.chipsLabel')
  const tabsLabel = text('agents.tabsLabel')

  return (
    <section className="section band-dark dots">
      <div className="rb-wrap ai-grid ai-flip">
        <div>
          <span className="eyebrow" {...s('agents.eyebrow')} />
          <h2 {...s('agents.title')} />
          <p className="lead" style={{ marginTop: '20px' }} {...s('agents.lead')} />
          <ul className="ai-chips" aria-label={chipsLabel} lang={en(chipsLabel)}>
            <li lang={en('llms.txt') ?? locale}>llms.txt</li>
            <li {...withLang(s('agents.chipMd'), locale)} />
            <li {...withLang(s('agents.chipSkills'), locale)} />
          </ul>
          <div className="cta-row" style={{ marginTop: '28px' }}>
            <a className="x-link link-arrow" href={docsUrl(HOME_DOCS.ai)} {...EXTERNAL} {...s('agents.docs')} />
          </div>
        </div>
        <AgentTabs label={tabsLabel} labelLang={en(tabsLabel)} locale={locale} tabs={tabs} />
      </div>
    </section>
  )
}

/**
 * Inside a list whose own `lang` may be English (for its label), each item
 * states its language outright, or it would inherit the list's.
 */
function withLang(props: Props, locale: Locale): { lang: string; children: ReactNode } {
  return { ...props, lang: props.lang ?? locale }
}
