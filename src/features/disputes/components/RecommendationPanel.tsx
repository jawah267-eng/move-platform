import { useState, type FormEvent } from 'react'
import { Lock } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Field } from '@/components/ui/Field'
import { Modal } from '@/components/ui/Modal'
import { SelectField } from '@/features/disputes/components/SelectField'
import { TextareaField } from '@/features/disputes/components/TextareaField'
import { useDisputes } from '@/features/disputes/context/dispute-context'
import {
  formatCurrency,
  formatDateTime,
  pick,
} from '@/features/disputes/lib/format'
import type {
  DisputeCase,
  LocalizedText,
  RecommendationOutcome,
} from '@/features/disputes/types/dispute.types'
import { useToast } from '@/components/ui/Toast'
import { useCopy, useI18n } from '@/i18n/context'

const outcomes: RecommendationOutcome[] = [
  'no_action',
  'amicable',
  'compensation',
  'expert_review',
]

export function RecommendationPanel({ dispute }: { dispute: DisputeCase }) {
  const t = useCopy()
  const { lang } = useI18n()
  const { toast } = useToast()
  const { saveRecommendation } = useDisputes()

  const [open, setOpen] = useState(false)
  const [outcome, setOutcome] = useState<RecommendationOutcome | ''>('')
  const [resolution, setResolution] = useState('')
  const [compensation, setCompensation] = useState('')
  const [reasoning, setReasoning] = useState('')
  const [internalNotes, setInternalNotes] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  const saved = dispute.recommendation

  const openForm = () => {
    setOutcome(saved?.outcome ?? '')
    setResolution(saved?.resolution[lang] ?? '')
    setCompensation(saved ? String(saved.compensation) : '')
    setReasoning(saved?.reasoning[lang] ?? '')
    setInternalNotes(saved?.internalNotes[lang] ?? '')
    setError('')
    setOpen(true)
  }

  const close = () => {
    if (saving) return
    setOpen(false)
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError('')

    if (!outcome) {
      setError(t.disputes.actions.requiredOutcome)
      return
    }
    if (resolution.trim().length < 6) {
      setError(t.disputes.actions.requiredResolution)
      return
    }
    if (reasoning.trim().length < 10) {
      setError(t.disputes.actions.requiredReasoning)
      return
    }

    const resolutionText: LocalizedText = {
      en: resolution.trim(),
      ar: resolution.trim(),
    }

    setSaving(true)
    try {
      await saveRecommendation(dispute.id, {
        outcome,
        resolution: resolutionText,
        compensation: Number(compensation) || 0,
        reasoning: { en: reasoning.trim(), ar: reasoning.trim() },
        internalNotes: {
          en: internalNotes.trim(),
          ar: internalNotes.trim(),
        },
      })
      toast({
        title: t.disputes.actions.successRecommendation,
        description: t.disputes.actions.successRecommendationBody,
      })
      setOpen(false)
    } catch (caught) {
      setError(
        caught instanceof Error ? caught.message : t.disputes.list.errorTitle,
      )
    } finally {
      setSaving(false)
    }
  }

  return (
    <div>
      {saved ? (
        <article className="border border-ink/10 bg-linen/60 p-4">
          <p className="text-[10px] font-medium uppercase tracking-[0.12em] text-copper rtl:tracking-[0.02em]">
            {t.disputes.outcome[saved.outcome]}
          </p>

          {saved.compensation > 0 && (
            <div className="mt-3 flex items-baseline justify-between gap-4 border-b border-ink/10 pb-3">
              <p className="label text-ink/35">{t.disputes.actions.amountLabel}</p>
              <p
                dir="ltr"
                className="font-display text-2xl leading-none text-ink"
              >
                {formatCurrency(saved.compensation, lang)}
              </p>
            </div>
          )}

          <p className="mt-3 text-[12px] font-medium leading-relaxed text-ink/75">
            {pick(saved.resolution, lang)}
          </p>

          <div className="mt-4">
            <p className="label text-ink/35">{t.disputes.actions.reasoningLabel}</p>
            <p className="mt-1.5 text-[11px] leading-relaxed text-ink/50">
              {pick(saved.reasoning, lang)}
            </p>
          </div>

          {(saved.internalNotes.en || saved.internalNotes.ar) && (
            <div className="mt-4 border-s-2 border-s-copper/40 ps-3">
              <p className="flex items-center gap-1.5 text-[9px] uppercase tracking-[0.12em] text-copper rtl:tracking-[0.02em]">
                <Lock className="size-2.5" aria-hidden="true" />
                {t.disputes.actions.internalNotesLabel}
              </p>
              <p className="mt-1.5 text-[11px] leading-relaxed text-ink/50">
                {pick(saved.internalNotes, lang)}
              </p>
            </div>
          )}

          <p className="mt-4 border-t border-ink/10 pt-3 text-[10px] leading-relaxed text-ink/35">
            {t.disputes.details.recommendationSavedBy.replace(
              '{name}',
              pick(saved.reviewer, lang),
            )}{' '}
            · {formatDateTime(saved.createdAt, lang)}
          </p>
        </article>
      ) : (
        <p className="border-t border-ink/10 pt-4 text-[12px] leading-relaxed text-ink/50">
          {t.disputes.details.recommendationEmpty}
        </p>
      )}

      <Button variant="outline" className="mt-4 w-full" onClick={openForm}>
        {saved
          ? t.disputes.details.editRecommendation
          : t.disputes.details.addRecommendation}
      </Button>

      <p className="mt-4 border-t border-ink/10 pt-3 text-[10px] leading-relaxed text-ink/35">
        {t.disputes.details.recommendationDisclaimer}
      </p>

      <Modal open={open} onClose={close} title={t.disputes.details.recommendationTitle}>
        <p className="text-[12px] leading-relaxed text-ink/55">
          {t.disputes.details.recommendationIntro}
        </p>

        <form onSubmit={handleSubmit} className="mt-5 space-y-5">
          <SelectField
            id="recommendation-outcome"
            label={t.disputes.actions.outcomeLabel}
            value={outcome}
            onChange={(event) =>
              setOutcome(event.target.value as RecommendationOutcome | '')
            }
          >
            <option value="">{t.disputes.actions.selectOutcome}</option>
            {outcomes.map((option) => (
              <option key={option} value={option}>
                {t.disputes.outcome[option]}
              </option>
            ))}
          </SelectField>

          <TextareaField
            id="recommendation-resolution"
            label={t.disputes.actions.resolutionLabel}
            value={resolution}
            onChange={(event) => setResolution(event.target.value)}
            placeholder={t.disputes.actions.resolutionPlaceholder}
            rows={3}
            required
          />

          <Field
            id="recommendation-compensation"
            label={t.disputes.actions.amountLabel}
            type="number"
            inputMode="decimal"
            value={compensation}
            onChange={(event) => setCompensation(event.target.value)}
            hint={t.disputes.actions.amountHint}
            placeholder="0"
          />

          <TextareaField
            id="recommendation-reasoning"
            label={t.disputes.actions.reasoningLabel}
            value={reasoning}
            onChange={(event) => setReasoning(event.target.value)}
            placeholder={t.disputes.actions.reasoningPlaceholder}
            rows={5}
            required
          />

          <TextareaField
            id="recommendation-internal"
            label={t.disputes.actions.internalNotesLabel}
            value={internalNotes}
            onChange={(event) => setInternalNotes(event.target.value)}
            placeholder={t.disputes.actions.internalNotesPlaceholder}
            hint={t.disputes.actions.optional}
            rows={3}
          />

          {error && (
            <p
              role="alert"
              className="border-s-2 border-clay bg-clay/[0.045] px-3 py-2.5 text-[11px] leading-relaxed text-clay"
            >
              {error}
            </p>
          )}

          <div className="flex flex-wrap justify-end gap-3">
            <Button type="button" variant="outline" onClick={close} disabled={saving}>
              {t.disputes.actions.cancel}
            </Button>
            <Button type="submit" variant="primary" disabled={saving}>
              {saving
                ? t.disputes.actions.submitting
                : t.disputes.actions.saveRecommendation}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
