import { useState, type FormEvent } from 'react'
import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'
import { useToast } from '@/components/ui/Toast'
import { SelectField } from '@/features/office/components/SelectField'
import { TextareaField } from '@/features/office/components/TextareaField'
import { useOfficeCopy } from '@/features/office/i18n/useOfficeCopy'
import { officeErrorMessage } from '@/features/office/lib/errors'
import { DISPUTE_REASONS } from '@/features/office/lib/useDisputeDrafts'
import type { DisputeDraft, DisputeReason } from '@/features/office/types/office.types'

type DisputeDraftModalProps = {
  open: boolean
  bookingId: string
  /** Reasons that already have a draft; they cannot be chosen again. */
  used: DisputeReason[]
  create: (reason: DisputeReason, description: string) => Promise<DisputeDraft>
  onClose: () => void
}

function DraftForm({
  bookingId,
  used,
  create,
  onClose,
}: Omit<DisputeDraftModalProps, 'open'>) {
  const t = useOfficeCopy()
  const { toast } = useToast()
  const copy = t.dispute.modal
  const [reason, setReason] = useState<DisputeReason>(
    () => DISPUTE_REASONS.find((item) => !used.includes(item)) ?? DISPUTE_REASONS[0],
  )
  const [description, setDescription] = useState('')
  const [fieldError, setFieldError] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError('')
    if (!description.trim()) {
      setFieldError(t.validation.required)
      return
    }

    setSaving(true)
    try {
      const draft = await create(reason, description)
      toast({
        title: t.dispute.toast.created,
        description: `${draft.id} · ${bookingId}`,
      })
      onClose()
    } catch (caught) {
      setError(officeErrorMessage(caught, t.errors))
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      <p className="border-s-2 border-s-copper/40 bg-copper/[0.035] px-4 py-3 text-[12px] leading-relaxed text-ink/60">
        {copy.note}
      </p>
      <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-5">
        <SelectField
          id="dispute-reason"
          label={copy.reasonLabel}
          value={reason}
          onChange={(event) => setReason(event.target.value as DisputeReason)}
        >
          {DISPUTE_REASONS.map((item) => (
            <option key={item} value={item} disabled={used.includes(item)}>
              {t.dispute.reason[item]}
            </option>
          ))}
        </SelectField>
        <TextareaField
          id="dispute-description"
          label={copy.descriptionLabel}
          hint={copy.descriptionHint}
          placeholder={copy.descriptionPlaceholder}
          value={description}
          onChange={(event) => {
            setDescription(event.target.value)
            setFieldError('')
          }}
          error={fieldError || undefined}
          required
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
          <Button variant="outline" onClick={onClose} disabled={saving}>
            {t.common.cancel}
          </Button>
          <Button type="submit" disabled={saving}>
            {saving ? copy.saving : copy.submit}
          </Button>
        </div>
      </form>
    </>
  )
}

export function DisputeDraftModal({ open, bookingId, used, create, onClose }: DisputeDraftModalProps) {
  const t = useOfficeCopy()

  return (
    <Modal open={open} onClose={onClose} title={t.dispute.modal.title}>
      {/* Keyed on the saved reasons so the form resets after each saved draft. */}
      <DraftForm
        key={used.join(',')}
        bookingId={bookingId}
        used={used}
        create={create}
        onClose={onClose}
      />
    </Modal>
  )
}
