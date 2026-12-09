import type { ChangeEventHandler, ReactNode } from 'react'
import { ChevronDown } from 'lucide-react'

type SelectFieldProps = {
  id: string
  label: string
  value: string
  onChange: ChangeEventHandler<HTMLSelectElement>
  children: ReactNode
  className?: string
}

export function SelectField({
  id,
  label,
  value,
  onChange,
  children,
  className,
}: SelectFieldProps) {
  return (
    <div className={className}>
      <label htmlFor={id} className="label text-ink/45">
        {label}
      </label>
      <div className="relative mt-2 border-b border-ink/15 transition-colors duration-300 focus-within:border-ink/60">
        <select
          id={id}
          name={id}
          value={value}
          onChange={onChange}
          className="h-11 w-full appearance-none bg-transparent pe-8 text-sm text-ink focus:outline-none"
        >
          {children}
        </select>
        <ChevronDown
          aria-hidden="true"
          className="pointer-events-none absolute end-0 top-1/2 size-3.5 -translate-y-1/2 text-ink/40"
        />
      </div>
    </div>
  )
}
