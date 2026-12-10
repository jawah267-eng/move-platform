import { useOfficeCopy } from '@/features/office/i18n/useOfficeCopy'
import { formatCurrency, formatMileage, formatNumber } from '@/features/office/lib/format'
import { compareReports } from '@/features/office/lib/selectors'
import type { DamageItem, InspectionReport } from '@/features/office/types/office.types'
import { useI18n } from '@/i18n/context'
import { cn } from '@/lib/cn'

type ReportComparisonProps = {
  handover: InspectionReport
  /** The return as typed so far; empty numbers are NaN. */
  returnDraft: InspectionReport
  allowancePerDay: number
  days: number
}

type Tone = 'clay' | 'sage'

const TONE: Record<Tone, string> = {
  clay: 'text-clay',
  sage: 'text-sage',
}

function Row({
  label,
  value,
  note,
  tone,
  live,
}: {
  label: string
  value: string
  note?: string
  tone?: Tone
  live?: boolean
}) {
  return (
    <div className="border-t border-ink/10 py-4">
      <dt className="label text-ink/35">{label}</dt>
      <dd className="mt-2">
        <span
          dir="ltr"
          className={cn(
            'block font-display text-[1.6rem] leading-none text-start rtl:text-end',
            tone ? TONE[tone] : 'text-ink',
          )}
        >
          {value}
        </span>
        {note && (
          <span
            aria-live={live ? 'polite' : undefined}
            className={cn(
              'mt-2 block text-[12px] leading-snug',
              tone === 'clay' ? 'text-clay' : 'text-ink/50',
            )}
          >
            {note}
          </span>
        )}
      </dd>
    </div>
  )
}

function DamageList({
  title,
  hint,
  damages,
  empty,
  fresh,
}: {
  title: string
  hint?: string
  damages: DamageItem[]
  empty: string
  fresh?: boolean
}) {
  const t = useOfficeCopy()
  const { lang } = useI18n()

  return (
    <section className="border-t border-ink/10 pt-4">
      <div className="flex items-baseline justify-between gap-4">
        <h3 className={cn('text-[12px] font-medium', fresh ? 'text-clay' : 'text-ink/70')}>
          {title}
        </h3>
        <span className="text-[10px] text-ink/35">{formatNumber(damages.length, lang)}</span>
      </div>
      {hint && <p className="mt-1 text-[11px] text-ink/35">{hint}</p>}
      {damages.length > 0 ? (
        <ul className="mt-2">
          {damages.map((damage) => (
            <li
              key={damage.id}
              className={cn(
                'border-s-2 py-2.5 ps-3',
                fresh ? 'border-clay bg-clay/[0.025]' : 'border-ink/15',
              )}
            >
              <p className="text-[12.5px] font-medium leading-snug text-ink/80">
                {t.inspection.areas[damage.area]}
              </p>
              <p className="mt-0.5 text-[10px] uppercase tracking-[0.1em] text-ink/35 rtl:tracking-[0.02em]">
                {t.inspection.severities[damage.severity]}
                {damage.repairEstimate !== undefined && (
                  <>
                    {' · '}
                    <span dir="ltr">{formatCurrency(damage.repairEstimate, lang)}</span>
                  </>
                )}
              </p>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-2 text-[12px] text-ink/45">{empty}</p>
      )}
    </section>
  )
}

/** Live handover versus return panel. All figures come from compareReports. */
export function ReportComparison({
  handover,
  returnDraft,
  allowancePerDay,
  days,
}: ReportComparisonProps) {
  const t = useOfficeCopy()
  const { lang } = useI18n()
  const copy = t.returnReport.comparison
  const result = compareReports(handover, returnDraft, allowancePerDay, days)

  const hasReturnMileage = Number.isFinite(returnDraft.mileage)
  const variance = result.mileageVariance
  const mileageTone: Tone | undefined =
    variance === null ? undefined : variance > 0 ? 'clay' : 'sage'
  const mileageNote =
    variance === null
      ? undefined
      : variance > 0
        ? copy.over.replace('{value}', formatMileage(variance, lang))
        : variance < 0
          ? copy.under.replace('{value}', formatMileage(Math.abs(variance), lang))
          : copy.exact

  const level = result.energyVariance
  const levelNote =
    level === null
      ? copy.waiting
      : level < 0
        ? copy.levelChange.down.replace('{value}', formatNumber(Math.abs(level), lang))
        : level > 0
          ? copy.levelChange.up.replace('{value}', formatNumber(level, lang))
          : copy.levelChange.same

  const fresh = result.newDamages
  const repairNote =
    fresh.length === 0
      ? undefined
      : result.estimatedCount === 0
        ? copy.repairNone
        : result.estimatedCount < fresh.length
          ? copy.repairPartial
              .replace('{n}', formatNumber(result.estimatedCount, lang))
              .replace('{total}', formatNumber(fresh.length, lang))
          : undefined

  return (
    <aside
      aria-label={copy.title}
      className="border border-ink/10 bg-linen/50 p-5 sm:p-6"
    >
      <p className="label text-copper">{copy.label}</p>
      <h2 className="mt-3 font-display text-[2rem] leading-none text-ink">{copy.title}</h2>
      <p className="mt-2 text-[12px] leading-relaxed text-ink/45">{copy.hint}</p>

      <dl className="mt-5">
        <Row
          label={t.inspection.fields.mileage}
          value={
            hasReturnMileage
              ? `${formatNumber(handover.mileage, lang)} → ${formatNumber(returnDraft.mileage, lang)}`
              : `${formatNumber(handover.mileage, lang)} → …`
          }
          note={
            result.odometerBelowHandover
              ? copy.belowHandover
              : hasReturnMileage
                ? undefined
                : copy.waiting
          }
          tone={result.odometerBelowHandover ? 'clay' : undefined}
        />
        <Row
          label={copy.driven}
          value={
            result.distanceDriven === null || result.odometerBelowHandover
              ? '—'
              : formatMileage(result.distanceDriven, lang)
          }
          note={mileageNote}
          tone={result.odometerBelowHandover ? undefined : mileageTone}
          live
        />
        <p className="-mt-1 pb-4 text-[11px] leading-snug text-ink/40">
          {copy.allowance
            .replace('{days}', formatNumber(days, lang))
            .replace('{perDay}', formatMileage(allowancePerDay, lang))
            .replace('{total}', formatMileage(result.allowance, lang))}
        </p>
        <Row
          label={t.inspection.fields.level}
          value={
            Number.isFinite(returnDraft.energyLevel)
              ? `${formatNumber(handover.energyLevel, lang)}% → ${formatNumber(returnDraft.energyLevel, lang)}%`
              : `${formatNumber(handover.energyLevel, lang)}% → …`
          }
          note={levelNote}
          tone={level !== null && level < 0 ? 'clay' : undefined}
        />
        <Row
          label={t.inspection.fields.condition}
          value={`${t.booking.condition[handover.condition]} → ${t.booking.condition[returnDraft.condition]}`}
          note={copy.conditionChange[result.conditionChange]}
          tone={result.conditionChange === 'worse' ? 'clay' : undefined}
        />
      </dl>

      <div className="mt-2 space-y-6">
        <DamageList
          title={copy.newDamages}
          hint={copy.newDamagesHint}
          damages={fresh}
          empty={copy.noneNew}
          fresh
        />
        <DamageList
          title={copy.existingDamages}
          damages={result.preExistingDamages}
          empty={copy.noneExisting}
        />
      </div>

      <div className="mt-6 border-t border-ink/10 pt-4">
        <p className="label text-ink/35">{copy.repair}</p>
        <p
          dir="ltr"
          className={cn(
            'mt-2 font-display text-[1.6rem] leading-none text-start rtl:text-end',
            result.repairTotal > 0 ? 'text-clay' : 'text-ink',
          )}
        >
          {formatCurrency(result.repairTotal, lang)}
        </p>
        {repairNote && <p className="mt-2 text-[12px] leading-snug text-ink/50">{repairNote}</p>}
      </div>
    </aside>
  )
}
