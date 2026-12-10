import { Button } from '@/components/ui/Button'

export function DisputeError({
  title,
  body,
  retryLabel,
  onRetry,
}: {
  title: string
  body: string
  retryLabel: string
  onRetry: () => void
}) {
  return (
    <div
      role="alert"
      className="border-s-2 border-clay bg-clay/[0.045] px-5 py-6"
    >
      <p className="text-[13px] font-medium text-clay">{title}</p>
      <p className="mt-2 max-w-lg text-[12px] leading-relaxed text-ink/55">{body}</p>
      <Button variant="outline" className="mt-4" onClick={onRetry}>
        {retryLabel}
      </Button>
    </div>
  )
}

export function DisputeEmpty({
  title,
  body,
  actionLabel,
  onAction,
}: {
  title: string
  body: string
  actionLabel?: string
  onAction?: () => void
}) {
  return (
    <div className="border border-ink/10 bg-linen/40 px-5 py-10">
      <p className="font-display text-2xl leading-tight text-ink/70">{title}</p>
      <p className="mt-2 max-w-md text-[12px] leading-relaxed text-ink/45">{body}</p>
      {actionLabel && onAction && (
        <Button variant="outline" className="mt-5" onClick={onAction}>
          {actionLabel}
        </Button>
      )}
    </div>
  )
}
