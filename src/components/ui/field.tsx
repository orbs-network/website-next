import * as React from 'react'

import { cn } from '@/lib/utils'

export interface FieldProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'size'> {
  /** The field's name, shown above it at all times and tied to it with `for`. */
  label?: string
  error?: string
}

/**
 * The label above a `Field`, `Textarea` or a form's own `<select>`, so the
 * three read as one set.
 */
export const FIELD_LABEL = 'text-[13px] font-medium leading-snug text-rb-fg-2'

/**
 * The control itself: the rebuilt newsletter input's box (48px, 1px
 * `--rb-line-2` on `--rb-surface`, square), with the rebuilt focus outline.
 * 16px text, not the newsletter's 15px: below 16px iOS zooms the page on focus.
 */
export const FIELD_CONTROL = cn(
  'w-full min-w-0 border bg-rb-surface px-4 text-base text-rb-fg transition-colors',
  'placeholder:text-rb-muted',
  'outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rb-accent',
  'disabled:cursor-not-allowed disabled:opacity-60'
)

/** Border colour by state: an error keeps its colour through focus. */
export function fieldBorder(error: boolean): string {
  return error ? 'border-[var(--destructive)]' : 'border-rb-line-2 hover:border-rb-muted focus:border-rb-accent'
}

/**
 * A text input with a persistent, visible label (design QA, 16 Dec 2026).
 *
 * The label used to be the placeholder, and with it the accessible name went
 * in `aria-label`: it vanished as soon as the reader typed. Now a real
 * `<label for>` names the input, and a placeholder appears only when one is
 * passed, as a hint about the answer rather than a second copy of the label.
 */
const Field = React.forwardRef<HTMLInputElement, FieldProps>(
  ({ className, label, error, disabled, type = 'text', id, ...props }, ref) => {
    const reactId = React.useId()
    const inputId = id ?? reactId
    const errorId = error ? `${inputId}-error` : undefined

    return (
      <div className={cn('flex w-full min-w-0 flex-col gap-2', className)}>
        {label ? (
          <label htmlFor={inputId} className={FIELD_LABEL}>
            {label}
          </label>
        ) : null}
        <input
          ref={ref}
          id={inputId}
          type={type}
          disabled={disabled}
          aria-invalid={error ? true : undefined}
          aria-describedby={errorId}
          className={cn(FIELD_CONTROL, 'h-12', fieldBorder(Boolean(error)))}
          {...props}
        />
        {error ? (
          <p id={errorId} className="text-detail text-coral-500">
            {error}
          </p>
        ) : null}
      </div>
    )
  }
)
Field.displayName = 'Field'

export { Field }
