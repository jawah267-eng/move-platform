import { cn } from '@/lib/cn'

type LogoProps = {
  className?: string
  wordmarkClassName?: string
  compact?: boolean
}

export function Logo({ className, wordmarkClassName, compact = false }: LogoProps) {
  return (
    <span
      role="img"
      aria-label="AERA"
      className={cn('inline-flex items-center gap-3 text-current', className)}
    >
      <svg
        viewBox="0 0 32 32"
        fill="none"
        aria-hidden="true"
        className="size-7 shrink-0"
      >
        <circle cx="16" cy="16" r="14.5" stroke="currentColor" strokeOpacity="0.32" />
        <path d="M4 21h24" stroke="currentColor" strokeWidth="1" strokeLinecap="round" />
        <path
          d="M9.5 21a6.5 6.5 0 0 1 13 0"
          stroke="currentColor"
          strokeWidth="1.15"
          strokeLinecap="round"
        />
        <circle cx="16" cy="11.2" r="1.35" fill="currentColor" />
      </svg>
      {!compact && (
        <span
          aria-hidden="true"
          className={cn(
            'text-[0.82rem] font-medium uppercase leading-none tracking-[0.32em]',
            wordmarkClassName,
          )}
        >
          Aera
        </span>
      )}
    </span>
  )
}
