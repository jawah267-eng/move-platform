import type { ChangeEventHandler, ReactNode } from 'react'
import { ChevronDown } from 'lucide-react'
import { cn } from '@/lib/cn'

type SelectFieldProps = {
  id: string
  label: string
  value: string
  onChange: ChangeEventHandler<HTMLSelectElement>
  children: ReactNode
  error?: string
  className?: string
}

export function SelectField({
  id,
  label,
  value,
  onChange,
  children,
  error,
  className,
}: SelectFieldProps) {
  return (
    <div className={className}>
      <label htmlFor={id} className="label text-ink/45">
        {label}
      </label>
      <div
        className={cn(
          'relative mt-2 border-b transition-colors duration-300',
          error ? 'border-clay' : 'border-ink/15 focus-within:border-ink/60',
        )}
      >
        <select
          id={id}
          name={id}
          value={value}
          onChange={onChange}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-error` : undefined}
          className="h-11 w-full appearance-none bg-transparent pe-8 text-sm text-ink focus:outline-none"
        >
          {children}
        </select>
        <ChevronDown
          aria-hidden="true"
          className="pointer-events-none absolute end-0 top-1/2 size-3.5 -translate-y-1/2 text-ink/40"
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
