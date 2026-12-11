import { useState } from 'react'
import { Maximize2, Minus, Plus } from 'lucide-react'
import { useCopy, useI18n } from '@/i18n/context'
import { Modal } from '@/components/ui/Modal'
import { StoredImage, useSignedStorageUrl } from '@/components/ui/StoredImage'
import { STORAGE_BUCKETS } from '@/lib/storage'
import {
  energyVariance,
  mileageAllowance,
  mileageDriven,
  mileageVariance,
  newDamages,
  preExistingDamages,
} from '@/features/disputes/lib/selectors'
import {
  formatCurrency,
  formatMileage,
  formatNumber,
  formatPercent,
  pick,
} from '@/features/disputes/lib/format'
import type {
  DamageItem,
  DisputeCase,
  EvidenceImage,
  InspectionReport,
} from '@/features/disputes/types/dispute.types'
import { cn } from '@/lib/cn'

/**
 * Directly displayable src for rows without a storage path. Hash
 * references ('sha256:…') and SVG placeholder tiles are not real photos,
 * so they fall through to the empty treatment instead of a broken image.
 */
function fallbackSrc(image: EvidenceImage): string | undefined {
  if (!image.src) return undefined
  if (image.src.startsWith('sha256:')) return undefined
  if (image.src.startsWith('data:image/svg')) return undefined
  return image.src
}

function ReportSummary({
  report,
  title,
  index,
}: {
  report: InspectionReport
  title: string
  index: string
}) {
  const t = useCopy()
  const { lang } = useI18n()

  return (
    <section className="border border-ink/10 bg-linen/50 p-5 md:p-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="label text-copper">{index}</p>
          <h3 className="mt-2 font-display text-2xl leading-none text-ink">{title}</h3>
        </div>
        <p className="text-end text-[10px] uppercase leading-relaxed tracking-[0.12em] text-ink/35 rtl:tracking-[0.02em]">
          {t.disputes.details.inspectedAt}
          <span className="mt-1 block text-[11px] normal-case tracking-normal text-ink/55">
            {new Intl.DateTimeFormat(
              lang === 'ar' ? 'ar-SY-u-nu-latn' : 'en-GB',
              { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' },
            ).format(new Date(report.inspectedAt))}
          </span>
        </p>
      </div>

      <dl className="mt-5 grid grid-cols-2 gap-x-5 gap-y-4 border-y border-ink/10 py-4">
        <div>
          <dt className="label text-ink/35">{t.disputes.details.mileage}</dt>
          <dd className="mt-1.5 text-[13px] text-ink/75">
            {formatMileage(report.mileage, lang)}
          </dd>
        </div>
        <div>
          <dt className="label text-ink/35">{t.disputes.details.energy}</dt>
          <dd className="mt-1.5 text-[13px] text-ink/75">
            {formatPercent(report.energyLevel, lang)}
          </dd>
        </div>
        <div>
          <dt className="label text-ink/35">{t.disputes.details.condition}</dt>
          <dd className="mt-1.5 text-[13px] text-ink/75">
            {t.disputes.condition[report.condition]}
          </dd>
        </div>
        <div>
          <dt className="label text-ink/35">{t.disputes.details.inspector}</dt>
          <dd className="mt-1.5 text-[13px] text-ink/75">{report.inspector}</dd>
        </div>
      </dl>

      <div className="mt-4">
        <p className="label text-ink/35">{t.disputes.details.notes}</p>
        <p className="mt-2 text-[12px] leading-relaxed text-ink/55">
          {pick(report.notes, lang)}
        </p>
      </div>
    </section>
  )
}

function DamageRow({
  damage,
  kind,
}: {
  damage: DamageItem
  kind: 'existing' | 'new'
}) {
  const t = useCopy()
  const { lang } = useI18n()

  return (
    <li
      className={cn(
        'border-s-2 py-3 ps-3',
        kind === 'new' ? 'border-s-clay bg-clay/[0.025]' : 'border-s-ink/15',
      )}
    >
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1">
        <p className="text-[12.5px] font-medium leading-snug text-ink/80">
          {t.disputes.area[damage.area]}
        </p>
        <span
          className={cn(
            'text-[9px] font-medium uppercase tracking-[0.12em] rtl:tracking-[0.02em]',
            kind === 'new' ? 'text-clay' : 'text-ink/35',
          )}
        >
          {kind === 'new'
            ? t.disputes.details.newDamage
            : t.disputes.details.preExisting}
        </span>
      </div>
      <p className="mt-1 text-[10px] uppercase tracking-[0.1em] text-ink/35 rtl:tracking-[0.02em]">
        {t.disputes.severity[damage.severity]}
        {damage.repairEstimate !== undefined && (
          <>
            {' · '}
            {t.disputes.details.repairEstimate}{' '}
            <span dir="ltr">{formatCurrency(damage.repairEstimate, lang)}</span>
          </>
        )}
      </p>
      <p className="mt-2 text-[12px] leading-relaxed text-ink/55">
        {pick(damage.note, lang)}
      </p>
    </li>
  )
}

export function EvidenceComparison({ dispute }: { dispute: DisputeCase }) {
  const t = useCopy()
  const { lang } = useI18n()
  const [preview, setPreview] = useState<EvidenceImage | null>(null)
  const previewSignedUrl = useSignedStorageUrl(
    STORAGE_BUCKETS.inspectionPhotos,
    preview?.storagePath,
  )
  const previewSrc = preview
    ? preview.storagePath
      ? previewSignedUrl
      : fallbackSrc(preview)
    : null

  const driven = mileageDriven(dispute)
  const allowance = mileageAllowance(dispute)
  const variance = mileageVariance(dispute)
  const energy = energyVariance(dispute)
  const existing = preExistingDamages(dispute)
  const fresh = newDamages(dispute)
  const images = [
    ...dispute.evidence.handover.images,
    ...dispute.evidence.return.images,
  ]

  const metrics = [
    {
      label: t.disputes.details.driven,
      value: formatMileage(driven, lang),
      note: t.disputes.details.allowance + ': ' + formatMileage(allowance, lang),
    },
    {
      label: t.disputes.details.differenceTitle,
      value:
        variance > 0
          ? '+' + formatMileage(variance, lang)
          : formatMileage(variance, lang),
      note:
        variance > 0
          ? t.disputes.details.over.replace('{value}', formatMileage(variance, lang))
          : t.disputes.details.within,
      tone: variance > 0 ? 'clay' : 'sage',
    },
    {
      label: t.disputes.details.energy,
      value: (energy > 0 ? '+' : '') + formatNumber(energy, lang),
      note: t.disputes.details.energyDifference.replace(
        '{value}',
        formatNumber(Math.abs(energy), lang),
      ),
      tone: energy < 0 ? 'clay' : 'sage',
    },
    {
      label: t.disputes.details.newDamagesTitle,
      value: formatNumber(fresh.length, lang),
      note:
        fresh.length > 0
          ? t.disputes.details.repairEstimate +
            ': ' +
            formatCurrency(
              fresh.reduce((total, item) => total + (item.repairEstimate ?? 0), 0),
              lang,
            )
          : t.disputes.details.noDamages,
      tone: fresh.length > 0 ? 'clay' : 'sage',
    },
  ]

  return (
    <div>
      <div className="grid gap-5 lg:grid-cols-2">
        <ReportSummary
          report={dispute.evidence.handover}
          title={t.disputes.details.handoverTitle}
          index="A"
        />
        <ReportSummary
          report={dispute.evidence.return}
          title={t.disputes.details.returnTitle}
          index="B"
        />
      </div>

      <div className="mt-5 grid grid-cols-2 gap-px border border-ink/10 bg-ink/10 lg:grid-cols-4">
        {metrics.map((metric) => (
          <div key={metric.label} className="bg-ivory p-4 md:p-5">
            <p className="text-[10px] font-medium uppercase leading-none tracking-[0.12em] text-ink/35 rtl:tracking-[0.02em]">
              {metric.label}
            </p>
            <p
              className={cn(
                'mt-2.5 font-display text-xl leading-none',
                metric.tone === 'clay'
                  ? 'text-clay'
                  : metric.tone === 'sage'
                    ? 'text-sage'
                    : 'text-ink',
              )}
            >
              <span dir="ltr">{metric.value}</span>
            </p>
            <p className="mt-2 text-[10px] leading-snug text-ink/40">{metric.note}</p>
          </div>
        ))}
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-2">
        <section>
          <div className="flex items-center justify-between gap-4 border-t border-ink/10 pt-4">
            <h3 className="text-[12px] font-medium text-ink/70">
              {t.disputes.details.existingDamagesTitle}
            </h3>
            <span className="text-[10px] text-ink/35">
              {formatNumber(existing.length, lang)}
            </span>
          </div>
          {existing.length > 0 ? (
            <ul className="mt-2">
              {existing.map((damage) => (
                <DamageRow key={damage.id} damage={damage} kind="existing" />
              ))}
            </ul>
          ) : (
            <p className="mt-3 text-[12px] text-ink/45">{t.disputes.details.noDamages}</p>
          )}
        </section>

        <section>
          <div className="flex items-center justify-between gap-4 border-t border-ink/10 pt-4">
            <h3 className="flex items-center gap-2 text-[12px] font-medium text-ink/70">
              <Plus className="size-3 text-clay" aria-hidden="true" />
              {t.disputes.details.newDamagesTitle}
            </h3>
            <span className="text-[10px] text-ink/35">
              {formatNumber(fresh.length, lang)}
            </span>
          </div>
          {fresh.length > 0 ? (
            <>
              <ul className="mt-2">
                {fresh.map((damage) => (
                  <DamageRow key={damage.id} damage={damage} kind="new" />
                ))}
              </ul>
              <p className="mt-3 flex items-center gap-2 border-t border-ink/10 pt-3 text-[11px] text-ink/45">
                <Minus className="size-3" aria-hidden="true" />
                {t.disputes.details.repairEstimate}
                <span dir="ltr" className="font-medium text-ink/70">
                  {formatCurrency(
                    fresh.reduce(
                      (total, item) => total + (item.repairEstimate ?? 0),
                      0,
                    ),
                    lang,
                  )}
                </span>
              </p>
            </>
          ) : (
            <p className="mt-3 text-[12px] text-ink/45">{t.disputes.details.noDamages}</p>
          )}
        </section>
      </div>

      <div className="mt-8">
        <p className="label text-ink/35">{t.disputes.details.images}</p>
        <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {images.map((image) => (
            <button
              key={image.id}
              type="button"
              onClick={() => setPreview(image)}
              className="group relative aspect-[4/3] overflow-hidden bg-stone/50 text-start focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-copper"
              aria-label={pick(image.alt, lang)}
            >
              <StoredImage
                bucket={STORAGE_BUCKETS.inspectionPhotos}
                path={image.storagePath}
                fallbackSrc={fallbackSrc(image)}
                alt={pick(image.alt, lang)}
                className="h-full w-full object-cover transition-transform duration-700 ease-out-expo group-hover:scale-[1.03]"
              />
              <span className="absolute inset-0 bg-forest/0 transition-colors duration-500 group-hover:bg-forest/10" />
              <span className="absolute bottom-2 end-2 flex size-7 items-center justify-center rounded-full bg-ivory/85 text-ink/60 opacity-0 transition-opacity duration-300 group-hover:opacity-100">
                <Maximize2 className="size-3" aria-hidden="true" />
              </span>
            </button>
          ))}
        </div>
      </div>

      <Modal
        open={preview !== null}
        onClose={() => setPreview(null)}
        title={preview ? pick(preview.alt, lang) : t.disputes.details.images}
      >
        {preview && (
          <div className="bg-forest/5">
            {previewSrc && (
              <img
                src={previewSrc}
                alt={pick(preview.alt, lang)}
                className="mx-auto max-h-[68vh] w-full object-contain"
              />
            )}
          </div>
        )}
      </Modal>
    </div>
  )
}
