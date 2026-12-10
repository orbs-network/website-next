'use client'

/* eslint-disable @next/next/no-img-element -- SVG logos, shown as published; next/image does not optimise SVG. */

import { useEffect, useRef, useState } from 'react'
import { copyText } from '../copy-button'
import {
  ALL_LOGOS,
  brandFile,
  DEFAULT_LOGO,
  LOGO_BACKGROUNDS,
  LOGO_LAYOUTS,
  LOGO_STYLES,
  logoFile,
  PREVIEW_WIDTH,
  type LogoChoice,
} from './brand-model'
import { DownloadArrow } from './brand-icons'
import { useBrandToast, type Words } from './brand-root'

export type LogoPickerWords = {
  layout: Words
  background: Words
  color: Words
  horizontal: Words
  stacked: Words
  mark: Words
  light: Words
  dark: Words
  mono: Words
  copySvg: Words
  downloadAll: Words
  previewAlt: Words
  svgCopied: Words
  copyFailed: Words
  /** "SVG" and "PNG", English in every language. */
  svgLang?: 'en'
}

async function fetchText(href: string) {
  const res = await fetch(href)
  if (!res.ok) throw new Error(`${res.status} for ${href}`)
  return res.text()
}

/**
 * The logo library: pick a layout, background and colour, see it on the stage,
 * and download or copy that file (reference `sync()`). The stage turns dark
 * with the background; the downloads follow the preview.
 */
export function LogoPicker({ words }: { words: LogoPickerWords }) {
  const [choice, setChoice] = useState<LogoChoice>(DEFAULT_LOGO)
  const toast = useBrandToast()
  const file = brandFile(logoFile(choice))

  // The markup of the logo on show, fetched ahead (the preview has just loaded
  // the same file, so it is a cache hit): copying it from the click itself
  // keeps the user activation the clipboard fallback needs, which a fetch
  // awaited after the click can outlast.
  const svgText = useRef(new Map<string, string>())
  useEffect(() => {
    const href = `${file}.svg`
    if (svgText.current.has(href)) return
    fetchText(href).then(
      (text) => svgText.current.set(href, text),
      (error: unknown) => console.warn('[brand] could not fetch the logo to copy', error)
    )
  }, [file])

  const copySvg = async () => {
    const href = `${file}.svg`
    try {
      const text = svgText.current.get(href) ?? (await fetchText(href))
      toast((await copyText(text)) ? words.svgCopied : words.copyFailed)
    } catch (error) {
      console.warn('[brand] could not fetch the logo to copy', error)
      toast(words.copyFailed)
    }
  }

  const seg = <K extends keyof LogoChoice>(
    key: K,
    values: readonly LogoChoice[K][],
    label: (v: LogoChoice[K]) => Words
  ) => (
    <div className="seg">
      {values.map((v) => {
        const w = label(v)
        return (
          <button
            key={v}
            type="button"
            className={choice[key] === v ? 'on' : undefined}
            aria-pressed={choice[key] === v}
            lang={w.lang}
            onClick={() => setChoice((c) => ({ ...c, [key]: v }))}
          >
            {w.text}
          </button>
        )
      })}
    </div>
  )

  return (
    <div className="lib">
      <div className="card ctrl">
        <div role="group" aria-labelledby="bk-layout">
          <h4 id="bk-layout" lang={words.layout.lang}>
            {words.layout.text}
          </h4>
          {seg('layout', LOGO_LAYOUTS, (v) => words[v])}
        </div>
        <div role="group" aria-labelledby="bk-bg">
          <h4 id="bk-bg" lang={words.background.lang}>
            {words.background.text}
          </h4>
          {seg('bg', LOGO_BACKGROUNDS, (v) => words[v])}
        </div>
        <div role="group" aria-labelledby="bk-style">
          <h4 id="bk-style" lang={words.color.lang}>
            {words.color.text}
          </h4>
          {seg('style', LOGO_STYLES, (v) => (v === 'colour' ? words.color : words.mono))}
        </div>
        <div className="dls">
          <a className="btn sm solid" href={`${file}.svg`} download lang={words.svgLang}>
            SVG
          </a>
          <a className="btn sm solid" href={`${file}.png`} download lang={words.svgLang}>
            PNG
          </a>
          <button className="btn sm" type="button" onClick={copySvg} lang={words.copySvg.lang}>
            {words.copySvg.text}
          </button>
          <a className="btn sm" href={ALL_LOGOS} download lang={words.downloadAll.lang}>
            {words.downloadAll.text} <DownloadArrow />
          </a>
        </div>
      </div>
      <div className={choice.bg === 'dark' ? 'card stage dark' : 'card stage'}>
        <img
          src={`${file}.svg`}
          alt={words.previewAlt.text}
          lang={words.previewAlt.lang}
          style={{ width: PREVIEW_WIDTH[choice.layout] }}
        />
      </div>
    </div>
  )
}
