import * as React from 'react'

import { cn } from '@/lib/utils'
import { FIELD_CONTROL, FIELD_LABEL, fieldBorder } from './field'

/**
 * The multi-line counterpart to `Field`, matching it line for line.
 *
 * Deliberately a sibling rather than a `multiline` prop on `Field`: the two
 * render different elements, so one component would have to branch on the prop
 * and forward a ref whose type depends on it. Two small components beat one
 * component with a union ref.
 */
export interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  /** The field's name, shown above it at all times and tied to it with `for`. */
  label?: string
  error?: string
}

const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, label, error, disabled, id, rows = 5, ...props }, ref) => {
    const reactId = React.useId()
    const textareaId = id ?? reactId
    const errorId = error ? `${textareaId}-error` : undefined

    return (
      <div className={cn('flex w-full min-w-0 flex-col gap-2', className)}>
        {label ? (
          <label htmlFor={textareaId} className={FIELD_LABEL}>
            {label}
          </label>
        ) : null}
        <textarea
          ref={ref}
          id={textareaId}
          rows={rows}
          disabled={disabled}
          aria-invalid={error ? true : undefined}
          aria-describedby={errorId}
          className={cn(FIELD_CONTROL, 'resize-y py-3', fieldBorder(Boolean(error)))}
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
Textarea.displayName = 'Textarea'

export { Textarea }
