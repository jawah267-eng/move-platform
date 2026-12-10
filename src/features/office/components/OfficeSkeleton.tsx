import { useOfficeCopy } from '@/features/office/i18n/useOfficeCopy'
import { cn } from '@/lib/cn'

export function Skeleton({ className }: { className?: string }) {
  return (
    <span aria-hidden="true" className={cn('block animate-pulse bg-ink/[0.07]', className)} />
  )
}

export function OfficePageSkeleton({ rows = 5 }: { rows?: number }) {
  const t = useOfficeCopy()

  return (
    <div aria-busy="true" className="space-y-10">
      <span className="sr-only">{t.common.loading}</span>
      <div className="space-y-4">
        <Skeleton className="h-3 w-40" />
        <Skeleton className="h-12 w-full max-w-xl" />
        <Skeleton className="h-4 w-full max-w-lg" />
      </div>
      <div className="border-t border-ink/10">
        {Array.from({ length: rows }).map((_, index) => (
          <div
            key={index}
            className="flex items-center justify-between gap-6 border-b border-ink/10 py-5"
          >
            <Skeleton className="h-3.5 w-32" />
            <Skeleton className="hidden h-3.5 w-40 sm:block" />
            <Skeleton className="h-3.5 w-24" />
          </div>
        ))}
      </div>
    </div>
  )
}
