import { usePlatform } from '@/features/platform/PlatformContext'
import { useCopy } from '@/i18n/context'

/** Minimal loading / error banner for pages backed by the platform cache. */
export function PlatformStatus({ className = '' }: { className?: string }) {
  const t = useCopy()
  const { loading, error, refresh } = usePlatform()

  if (error) {
    return (
      <div
        role="alert"
        className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-red-300/70 bg-red-50 px-5 py-4 text-sm text-red-800 ${className}`}
      >
        <span>
          {t.platform.common.errorTitle} — {t.platform.common.errorBody}
          <span className="mt-0.5 block text-[11px] text-red-700/70">{error}</span>
        </span>
        <button
          type="button"
          onClick={() => void refresh()}
          className="rounded-full border border-red-300 bg-white px-4 py-2 text-[12px] font-medium text-red-800 transition hover:bg-red-100"
        >
          {t.platform.common.retry}
        </button>
      </div>
    )
  }

  if (loading) {
    return (
      <p role="status" className={`text-sm text-ink/50 ${className}`}>
        {t.platform.common.loading} — {t.platform.common.loadingBody}
      </p>
    )
  }

  return null
}
