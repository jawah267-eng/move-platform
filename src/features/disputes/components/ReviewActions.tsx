import { useState, type FormEvent } from 'react'
import {
  ChevronRight,
  FileText,
  Handshake,
  MessageSquare,
  RefreshCw,
  Search,
} from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Field } from '@/components/ui/Field'
import { Modal } from '@/components/ui/Modal'
import { SelectField } from '@/features/disputes/components/SelectField'
import { TextareaField } from '@/features/disputes/components/TextareaField'
import { useDisputes } from '@/features/disputes/context/dispute-context'
import { formatCurrency, formatDateTime, formatNumber, pick } from '@/features/disputes/lib/format'
import type { DisputeCase, DisputeStatus } from '@/features/disputes/types/dispute.types'
import { useToast } from '@/components/ui/Toast'
import { useCopy, useI18n } from '@/i18n/context'

type ActionKind = 'evidence' | 'inspection' | 'settlement' | 'note' | 'status'

const statuses: DisputeStatus[] = [
  'new',
  'under_review',
  'awaiting_evidence',
  'resolved',
  'rejected',
]

export function ReviewActions({ dispute }: { dispute: DisputeCase }) {
  const t = useCopy()
  const { lang } = useI18n()
  const { toast } = useToast()
  const { requestAction, addNote, changeStatus } = useDisputes()

  const [active, setActive] = useState<ActionKind | null>(null)
  const [message, setMessage] = useState('')
  const [note, setNote] = useState('')
  const [status, setStatus] = useState<DisputeStatus>(dispute.status)
  const [amount, setAmount] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  const open = (kind: ActionKind) => {
    setActive(kind)
    setMessage('')
    setNote('')
    setStatus(dispute.status)
    setAmount('')
    setError('')
  }

  const close = () => {
    if (saving) return
    setActive(null)
  }

  const title = (() => {
    if (active === 'evidence') return t.disputes.actions.requestEvidenceTitle
    if (active === 'inspection') return t.disputes.actions.requestInspectionTitle
    if (active === 'settlement') return t.disputes.actions.suggestSettlementTitle
    if (active === 'note') return t.disputes.actions.addNoteTitle
    if (active === 'status') return t.disputes.actions.changeStatusTitle
    return ''
  })()

  const body = (() => {
    if (active === 'evidence') return t.disputes.actions.requestEvidenceBody
    if (active === 'inspection') return t.disputes.actions.requestInspectionBody
    if (active === 'settlement') return t.disputes.actions.suggestSettlementBody
    if (active === 'note') return t.disputes.actions.addNoteBody
    if (active === 'status') return t.disputes.actions.changeStatusBody
    return ''
  })()

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError('')

    if (active === 'evidence' || active === 'inspection' || active === 'settlement') {
      if (message.trim().length < 4) {
        setError(t.disputes.actions.requiredMessage)
        return
      }
    }
    if (active === 'note' && note.trim().length < 3) {
      setError(t.disputes.actions.requiredNote)
      return
    }
    if (active === 'status' && status === dispute.status) {
      setError(t.disputes.actions.requiredStatus)
      return
    }

    setSaving(true)
    try {
      if (active === 'evidence' || active === 'inspection' || active === 'settlement') {
        const kind =
          active === 'evidence'
            ? 'documents'
            : active === 'inspection'
              ? 'inspection'
              : 'settlement'
        const composed =
          active === 'settlement' && amount.trim() !== ''
            ? `${message.trim()}\n${t.disputes.actions.amountLabel}: ${formatCurrency(
                Number(amount) || 0,
                lang,
              )}`
            : message.trim()
        await requestAction(dispute.id, { kind, message: composed })
        toast({
          title: t.disputes.actions.successAction,
          description: t.disputes.actions.successActionBody,
        })
      }

      if (active === 'note') {
        await addNote(dispute.id, {
          en: note.trim(),
          ar: note.trim(),
        })
        toast({
          title: t.disputes.actions.successNote,
          description: t.disputes.actions.successNoteBody,
        })
      }

      if (active === 'status') {
        await changeStatus(dispute.id, status, note.trim() || undefined)
        toast({
          title: t.disputes.actions.successStatus,
          description: t.disputes.actions.successStatusBody,
        })
      }

      setActive(null)
    } catch (caught) {
      setError(
        caught instanceof Error ? caught.message : t.disputes.list.errorTitle,
      )
    } finally {
      setSaving(false)
    }
  }

  const actions = [
    {
      key: 'evidence' as const,
      label: t.disputes.actions.requestEvidence,
      icon: FileText,
    },
    {
      key: 'inspection' as const,
      label: t.disputes.actions.requestInspection,
      icon: Search,
    },
    {
      key: 'settlement' as const,
      label: t.disputes.actions.suggestSettlement,
      icon: Handshake,
    },
    {
      key: 'note' as const,
      label: t.disputes.actions.addNote,
      icon: MessageSquare,
    },
    {
      key: 'status' as const,
      label: t.disputes.actions.changeStatus,
      icon: RefreshCw,
    },
  ]

  return (
    <div>
      <div className="space-y-2.5">
        {actions.map((action) => {
          const Icon = action.icon
          return (
            <Button
              key={action.key}
              variant="outline"
              className="w-full justify-between"
              onClick={() => open(action.key)}
            >
              <span className="flex items-center gap-2.5">
                <Icon className="size-3.5 text-ink/45" aria-hidden="true" />
                {action.label}
              </span>
              <ChevronRight className="size-3.5 text-ink/30 rtl:rotate-180" aria-hidden="true" />
            </Button>
          )
        })}
      </div>

      <div className="mt-6 border-t border-ink/10 pt-4">
        <div className="flex items-baseline justify-between gap-4">
          <p className="label text-ink/40">{t.disputes.details.notesTitle}</p>
          <span className="text-[10px] text-ink/35">
            {formatNumber(dispute.reviewNotes.length, lang)}
          </span>
        </div>
        {dispute.reviewNotes.length === 0 ? (
          <p className="mt-3 text-[11px] leading-relaxed text-ink/45">
            {t.disputes.details.notesEmpty}
          </p>
        ) : (
          <ul className="mt-3 space-y-3">
            {[...dispute.reviewNotes]
              .sort(
                (a, b) =>
                  new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
              )
              .map((item) => (
                <li key={item.id} className="border-s border-ink/15 ps-3">
                  <div className="flex items-baseline justify-between gap-3">
                    <p className="text-[10px] font-medium text-ink/55">
                      {pick(item.author, lang)}
                    </p>
                    <time dateTime={item.createdAt} className="text-[9px] text-ink/30">
                      {formatDateTime(item.createdAt, lang)}
                    </time>
                  </div>
                  <p className="mt-1 text-[11px] leading-relaxed text-ink/50">
                    {pick(item.body, lang)}
                  </p>
                </li>
              ))}
          </ul>
        )}
      </div>

      <Modal open={active !== null} onClose={close} title={title}>
        <p className="text-[12px] leading-relaxed text-ink/55">{body}</p>

        <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-5">
          {(active === 'evidence' ||
            active === 'inspection' ||
            active === 'settlement') && (
            <>
              <TextareaField
                id="review-action-message"
                label={t.disputes.actions.messageLabel}
                value={message}
                onChange={(event) => setMessage(event.target.value)}
                placeholder={t.disputes.actions.messagePlaceholder}
                rows={4}
                required
              />
              {active === 'settlement' && (
                <Field
                  id="review-action-amount"
                  label={t.disputes.actions.amountLabel}
                  type="number"
                  inputMode="decimal"
                  value={amount}
                  onChange={(event) => setAmount(event.target.value)}
                  hint={t.disputes.actions.optional}
                  placeholder="0"
                />
              )}
            </>
          )}

          {active === 'note' && (
            <TextareaField
              id="review-action-note"
              label={t.disputes.actions.noteLabel}
              value={note}
              onChange={(event) => setNote(event.target.value)}
              placeholder={t.disputes.actions.notePlaceholder}
              rows={5}
              required
            />
          )}

          {active === 'status' && (
            <>
              <SelectField
                id="review-action-status"
                label={t.disputes.actions.statusLabel}
                value={status}
                onChange={(event) => setStatus(event.target.value as DisputeStatus)}
              >
                {statuses.map((option) => (
                  <option key={option} value={option}>
                    {t.disputes.status[option]}
                  </option>
                ))}
              </SelectField>
              <TextareaField
                id="review-action-status-note"
                label={t.disputes.actions.noteLabel}
                value={note}
                onChange={(event) => setNote(event.target.value)}
                placeholder={t.disputes.actions.notePlaceholder}
                hint={t.disputes.actions.optional}
                rows={3}
              />
              {(status === 'resolved' || status === 'rejected') &&
                status !== dispute.status && (
                  <p className="border-s-2 border-clay bg-clay/[0.045] px-3 py-2.5 text-[11px] leading-relaxed text-clay">
                    {status === 'resolved'
                      ? t.disputes.actions.warningResolved
                      : t.disputes.actions.warningRejected}
                  </p>
                )}
            </>
          )}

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
              {saving ? t.disputes.actions.submitting : t.disputes.actions.submit}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
