import { useState, type FormEvent } from 'react'
import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'
import { useToast } from '@/components/ui/Toast'
import { TextareaField } from '@/features/office/components/TextareaField'
import { useOffice } from '@/features/office/context/office-context'
import { useOfficeCopy } from '@/features/office/i18n/useOfficeCopy'
import { officeErrorMessage } from '@/features/office/lib/errors'
import { pick } from '@/features/office/lib/format'
import type { OfficeBookingCase } from '@/features/office/types/office.types'
import { useI18n } from '@/i18n/context'

type RejectBookingModalProps = {
  open: boolean
  /** Kept after closing so the dialog does not go blank while it animates out. */
  booking: OfficeBookingCase | null
  session: number
  onClose: () => void
}

function RejectForm({ booking, onClose }: { booking: OfficeBookingCase; onClose: () => void }) {
  const t = useOfficeCopy()
  const { lang } = useI18n()
  const { toast } = useToast()
  const { rejectBooking } = useOffice()
  const [reason, setReason] = useState('')
  const [fieldError, setFieldError] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const copy = t.requests.rejectModal

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError('')
    if (!reason.trim()) {
      setFieldError(t.validation.required)
      return
    }

    setSaving(true)
    try {
      await rejectBooking(booking.id, reason)
      toast({
        title: t.requests.toast.rejected,
        description: `${booking.id} · ${pick(booking.renter.name, lang)}`,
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
      <p className="text-[12px] leading-relaxed text-ink/55">
        {copy.body.replace('{id}', booking.id).replace('{name}', pick(booking.renter.name, lang))}
      </p>
      <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-5">
        <TextareaField
          id="reject-reason"
          label={copy.label}
          hint={copy.hint}
          placeholder={copy.placeholder}
          value={reason}
          onChange={(event) => {
            setReason(event.target.value)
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

export function RejectBookingModal({ open, booking, session, onClose }: RejectBookingModalProps) {
  const t = useOfficeCopy()

  return (
    <Modal open={open} onClose={onClose} title={t.requests.rejectModal.title}>
      {booking && <RejectForm key={`${booking.id}-${session}`} booking={booking} onClose={onClose} />}
    </Modal>
  )
}
