import type { ChangeEventHandler } from 'react'
import { cn } from '@/lib/cn'

type TextareaFieldProps = {
  id: string
  label: string
  value: string
  onChange: ChangeEventHandler<HTMLTextAreaElement>
  placeholder?: string
  hint?: string
  error?: string
  rows?: number
  required?: boolean
  className?: string
}

export function TextareaField({
  id,
  label,
  value,
  onChange,
  placeholder,
  hint,
  error,
  rows = 4,
  required,
  className,
}: TextareaFieldProps) {
  const describedBy =
    [error ? `${id}-error` : null, hint ? `${id}-hint` : null]
      .filter(Boolean)
      .join(' ') || undefined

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
          'mt-2 border-b transition-colors duration-300',
          error ? 'border-clay' : 'border-ink/15 focus-within:border-ink/60',
        )}
      >
        <textarea
          id={id}
          name={id}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          rows={rows}
          required={required}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className="w-full resize-y bg-transparent py-3 text-sm leading-relaxed text-ink placeholder:text-ink/25 focus:outline-none"
        />
      </div>
      {error && (
        <p id={`${id}-error`} className="mt-2 text-[12px] leading-snug text-clay">
          {error}
        </p>
      )}
    </div>
  )
}
