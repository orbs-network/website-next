'use client'

import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from 'react'
import {
  CONFIRM_PARAM,
  isConfirmOutcome,
  SUBSCRIBE_HONEYPOT_FIELD,
  SUBSCRIBE_LIMITS,
  validateSubscribeMessage,
} from '@/lib/subscribe-message'

/**
 * The closing section's newsletter signup (SPEC RB-05), double opt-in.
 *
 * Submitting asks `/api/subscribe/` to email a confirmation link; the link
 * (`/api/subscribe/confirm/`) does the subscribing and lands the reader back
 * here with `?newsletter=<outcome>`, which this reads once and removes.
 *
 * Bot check is the honeypot only (Sarbloc's call: no Turnstile). The route
 * answers every refusal with the same success-looking 200, so a filled
 * honeypot looks like success here too.
 *
 * The address is read from the form at submit rather than held in state, as
 * in the legacy form: autofill can write a value without the events React
 * would need to see it.
 */

type Text = { text: string; lang?: string }

export type NewsletterCopy = {
  title: ReactNode
  titleLang?: string
  description: ReactNode
  descriptionLang?: string
  emailLabel: Text
  subscribe: Text
  sending: Text
  /** After the POST: the link is on its way. */
  pending: Text
  /** After the link: subscribed. */
  confirmed: Text
  /** The POST failed: nothing was sent. */
  failed: Text
  /** The link was refused, expired or could not be completed. */
  confirmFailed: Text
  emailRequired: Text
  emailInvalid: Text
}

type State =
  | { kind: 'idle' }
  | { kind: 'sending' }
  | { kind: 'done'; message: Text }
  | { kind: 'error'; message: Text; field: boolean }

export function NewsletterSignup({ copy, locale }: { copy: NewsletterCopy; locale: string }) {
  const [state, setState] = useState<State>({ kind: 'idle' })
  const input = useRef<HTMLInputElement>(null)
  const ok = useRef<HTMLParagraphElement>(null)
  const id = useId()
  const ids = { title: `${id}-title`, desc: `${id}-desc`, email: `${id}-email`, err: `${id}-err` }

  // Back from the confirmation link: show how it went, once. The parameter is
  // removed so a refresh or a shared URL does not repeat the message.
  useEffect(() => {
    const url = new URL(window.location.href)
    const outcome = url.searchParams.get(CONFIRM_PARAM)
    if (!isConfirmOutcome(outcome)) return
    url.searchParams.delete(CONFIRM_PARAM)
    window.history.replaceState(window.history.state, '', url)
    // A state change from outside React (the URL), applied after hydration so
    // the prerendered HTML and the first client render agree.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setState(
      outcome === 'confirmed'
        ? { kind: 'done', message: copy.confirmed }
        : { kind: 'error', message: copy.confirmFailed, field: false }
    )
  }, [copy.confirmed, copy.confirmFailed])

  // Focus follows the outcome: the confirmation, or the field that needs fixing.
  useEffect(() => {
    if (state.kind === 'done') ok.current?.focus()
    if (state.kind === 'error' && state.field) input.current?.focus()
  }, [state])

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (state.kind === 'sending') return

    const data = new FormData(event.currentTarget)
    const email = String(data.get('email') ?? '')
    const result = validateSubscribeMessage({ email })
    if (!result.ok) {
      const message = result.errors.email === 'required' ? copy.emailRequired : copy.emailInvalid
      setState({ kind: 'error', message, field: true })
      return
    }

    setState({ kind: 'sending' })
    try {
      // Trailing slash: `trailingSlash: true` 308s the slashless form.
      const response = await fetch('/api/subscribe/', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          email: result.message.email,
          locale,
          [SUBSCRIBE_HONEYPOT_FIELD]: String(data.get(SUBSCRIBE_HONEYPOT_FIELD) ?? ''),
        }),
      })
      if (!response.ok) console.warn(`[newsletter] subscribe answered ${response.status}`)
      setState(
        response.ok ? { kind: 'done', message: copy.pending } : { kind: 'error', message: copy.failed, field: false }
      )
    } catch (error) {
      console.warn('[newsletter] subscribe request failed', error)
      setState({ kind: 'error', message: copy.failed, field: false })
    }
  }

  const sending = state.kind === 'sending'
  const button = sending ? copy.sending : copy.subscribe
  const error = state.kind === 'error' ? state.message : null
  const done = state.kind === 'done' ? state.message : null

  return (
    <div className="nl" id="newsletter">
      <div className="nl-copy">
        <h3 id={ids.title} lang={copy.titleLang}>
          {copy.title}
        </h3>
        <p id={ids.desc} lang={copy.descriptionLang}>
          {copy.description}
        </p>
      </div>
      <form
        className="nl-form"
        method="post"
        aria-labelledby={ids.title}
        aria-describedby={ids.desc}
        noValidate
        onSubmit={onSubmit}
      >
        {!done && (
          <>
            <div className="nl-fields">
              <label className="sr-only" htmlFor={ids.email} lang={copy.emailLabel.lang}>
                {copy.emailLabel.text}
              </label>
              <input
                ref={input}
                className="nl-input"
                id={ids.email}
                name="email"
                type="email"
                inputMode="email"
                autoComplete="email"
                placeholder="you@example.com"
                maxLength={SUBSCRIBE_LIMITS.email}
                required
                aria-describedby={ids.err}
                aria-invalid={state.kind === 'error' && state.field ? true : undefined}
                onInput={() => {
                  if (state.kind === 'error' && state.field) setState({ kind: 'idle' })
                }}
              />
              {/* Not `disabled`: that would drop focus mid-submit. A second press is ignored instead. */}
              <button
                className="btn btn-primary nl-btn"
                type="submit"
                aria-disabled={sending || undefined}
                lang={button.lang}
              >
                {button.text}
              </button>
            </div>
            {/*
              The honeypot. Off-screen rather than `display: none`, since some
              bots skip hidden inputs; `aria-hidden` and `tabIndex={-1}` keep it
              away from screen readers and the keyboard.
            */}
            <div className="absolute left-[-9999px] top-auto h-px w-px overflow-hidden" aria-hidden="true">
              <label htmlFor={`${id}-company`}>Company</label>
              <input
                id={`${id}-company`}
                name={SUBSCRIBE_HONEYPOT_FIELD}
                type="text"
                tabIndex={-1}
                autoComplete="off"
              />
            </div>
          </>
        )}
        <p className="nl-err" id={ids.err} aria-live="polite" lang={error?.lang}>
          {error?.text}
        </p>
        <p ref={ok} className="nl-ok" role="status" tabIndex={-1} hidden={!done}>
          <span className="nl-tick" aria-hidden="true" />
          <span lang={done?.lang}>{done?.text}</span>
        </p>
      </form>
    </div>
  )
}
