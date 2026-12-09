import type { ChangeEventHandler, ReactNode } from 'react'
import { Check } from 'lucide-react'
import { cn } from '@/lib/cn'

type CheckboxProps = {
  id: string
  checked: boolean
  onChange: ChangeEventHandler<HTMLInputElement>
  children: ReactNode
  error?: string
}

export function Checkbox({ id, checked, onChange, children, error }: CheckboxProps) {
  return (
    <div>
      <label htmlFor={id} className="flex cursor-pointer items-start gap-3">
        <input
          id={id}
          name={id}
          type="checkbox"
          checked={checked}
          onChange={onChange}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-error` : undefined}
          className="peer sr-only"
        />
        <span
          aria-hidden="true"
          className={cn(
            'mt-0.5 flex size-[18px] shrink-0 items-center justify-center border transition-colors duration-300 peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-copper',
            checked ? 'border-sage bg-sage' : 'border-ink/25 bg-transparent',
          )}
        >
          <Check
            className={cn(
              'size-3 text-ivory transition-opacity duration-200',
              checked ? 'opacity-100' : 'opacity-0',
            )}
          />
        </span>
        <span className="text-[12px] leading-relaxed text-ink/55">{children}</span>
      </label>
      {error && (
        <p id={`${id}-error`} className="mt-2 ps-[30px] text-[12px] leading-snug text-clay">
          {error}
        </p>
      )}
    </div>
  )
}
