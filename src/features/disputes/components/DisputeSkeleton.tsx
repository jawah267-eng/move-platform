import { cn } from '@/lib/cn'

export function Skeleton({ className }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn('block animate-pulse bg-ink/[0.07]', className)}
    />
  )
}

export function DisputePageSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div aria-busy="true" className="space-y-10">
      <div className="space-y-4">
        <Skeleton className="h-3 w-40" />
        <Skeleton className="h-12 w-full max-w-xl" />
        <Skeleton className="h-4 w-full max-w-lg" />
      </div>
      <div className="grid gap-px bg-ink/10 sm:grid-cols-2 lg:grid-cols-5">
        {Array.from({ length: 5 }).map((_, index) => (
          <div key={index} className="bg-ivory p-5">
            <Skeleton className="h-8 w-14" />
            <Skeleton className="mt-4 h-2.5 w-24" />
          </div>
        ))}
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
