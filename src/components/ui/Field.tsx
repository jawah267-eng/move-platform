import type {
  ChangeEventHandler,
  FocusEventHandler,
  InputHTMLAttributes,
  ReactNode,
} from 'react'
import { cn } from '@/lib/cn'

export type FieldProps = {
  id: string
  label: string
  value: string
  onChange: ChangeEventHandler<HTMLInputElement>
  onBlur?: FocusEventHandler<HTMLInputElement>
  error?: string
  hint?: string
  rightSlot?: ReactNode
  autoComplete?: string
  placeholder?: string
  type?: InputHTMLAttributes<HTMLInputElement>['type']
  inputMode?: InputHTMLAttributes<HTMLInputElement>['inputMode']
  autoCapitalize?: string
  disabled?: boolean
  autoFocus?: boolean
  className?: string
  required?: boolean
}

export function Field({
  id,
  label,
  value,
  onChange,
  onBlur,
  error,
  hint,
  rightSlot,
  autoComplete,
  placeholder,
  type = 'text',
  inputMode,
  autoCapitalize,
  disabled,
  autoFocus,
  className,
  required,
}: FieldProps) {
  const describedBy =
    [error ? `${id}-error` : null, hint ? `${id}-hint` : null].filter(Boolean).join(' ') ||
    undefined

  return (
    <div className={className}>
      <div className="flex items-baseline justify-between gap-4">
        <label htmlFor={id} className="label text-ink/45">
          {label}
        </label>
        {hint && (
          <span id={`${id}-hint`} className="text-[11px] leading-none text-ink/30">
            {hint}
          </span>
        )}
      </div>
      <div
        className={cn(
          'relative mt-2 border-b transition-colors duration-300',
          error ? 'border-clay' : 'border-ink/15 focus-within:border-ink/60',
        )}
      >
        <input
          id={id}
          name={id}
          type={type}
          value={value}
          onChange={onChange}
          onBlur={onBlur}
          autoComplete={autoComplete}
          placeholder={placeholder}
          inputMode={inputMode}
          autoCapitalize={autoCapitalize}
          disabled={disabled}
          autoFocus={autoFocus}
          required={required}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className="h-12 w-full bg-transparent pe-11 text-base text-ink placeholder:text-ink/25 focus:outline-none disabled:cursor-not-allowed disabled:opacity-50"
        />
        {rightSlot && (
          <div className="absolute inset-y-0 end-0 flex items-center">{rightSlot}</div>
        )}
      </div>
      {error && (
        <p id={`${id}-error`} className="mt-2 text-[12px] leading-snug text-clay">
          {error}
        </p>
      )}
    </div>
  )
}
