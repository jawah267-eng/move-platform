import { Button } from '@/components/ui/Button'
import { useOfficeCopy } from '@/features/office/i18n/useOfficeCopy'
import { formatDateTime, pick } from '@/features/office/lib/format'
import type { DisputeDraftsState } from '@/features/office/lib/useDisputeDrafts'
import { useI18n } from '@/i18n/context'

/** Sidebar card on the booking page listing the dispute drafts prepared here. */
export function DisputeDraftsCard({ state }: { state: DisputeDraftsState }) {
  const t = useOfficeCopy()
  const { lang } = useI18n()
  const copy = t.dispute.drafts

  return (
    <div className="border border-ink/10 p-5">
      <p className="label text-copper">{copy.label}</p>
      <h2 className="mt-2 font-display text-2xl leading-none text-ink">{copy.title}</h2>

      {state.loading ? (
        <p aria-busy="true" className="mt-4 text-[12px] text-ink/45">
          {copy.loading}
        </p>
      ) : state.error ? (
        <div role="alert" className="mt-4">
          <p className="text-[12px] text-clay">{copy.error}</p>
          <Button variant="outline" className="mt-3" onClick={state.reload}>
            {t.common.retry}
          </Button>
        </div>
      ) : state.drafts.length === 0 ? (
        <p className="mt-4 text-[12px] text-ink/45">{copy.empty}</p>
      ) : (
        <ul className="mt-4 divide-y divide-ink/10 border-t border-ink/10">
          {state.drafts.map((draft) => (
            <li key={draft.id} className="py-3">
              <div className="flex items-start justify-between gap-3">
                <p className="text-[13px] font-medium leading-snug text-ink/80">
                  {t.dispute.reason[draft.reason]}
                </p>
                <span className="shrink-0 text-[9px] font-medium uppercase tracking-[0.12em] text-copper rtl:tracking-[0.02em]">
                  {copy.status}
                </span>
              </div>
              <p className="mt-1 text-[11px] text-ink/45">
                <span dir="ltr">{draft.id}</span> · {formatDateTime(draft.createdAt, lang)}
              </p>
              <p className="mt-2 line-clamp-3 text-[12px] leading-relaxed text-ink/55">
                {pick(draft.description, lang)}
              </p>
            </li>
          ))}
        </ul>
      )}

      {state.allReasonsUsed && (
        <p className="mt-3 text-[11px] leading-snug text-ink/40">{copy.duplicate}</p>
      )}
    </div>
  )
}
