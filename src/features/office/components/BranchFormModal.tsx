import { useRef, useState, type FormEvent } from 'react'
import { Button } from '@/components/ui/Button'
import { Checkbox } from '@/components/ui/Checkbox'
import { Field } from '@/components/ui/Field'
import { Modal } from '@/components/ui/Modal'
import { useToast } from '@/components/ui/Toast'
import { useOffice } from '@/features/office/context/office-context'
import { useOfficeCopy } from '@/features/office/i18n/useOfficeCopy'
import { officeErrorMessage } from '@/features/office/lib/errors'
import { branchToForm, emptyBranchForm, formToBranchInput } from '@/features/office/lib/branchForm'
import {
  validateBranch,
  type BranchErrors,
  type BranchFormValues,
} from '@/features/office/lib/validation'
import type { Branch } from '@/features/office/types/office.types'

type BranchFormModalProps = {
  open: boolean
  /** Omit to add a new branch, pass a branch to edit it. */
  branch?: Branch | null
  /** Change it each time the dialog opens so the form starts from fresh values. */
  session?: number
  onClose: () => void
}

function BranchForm({ branch, onClose }: { branch: Branch | null; onClose: () => void }) {
  const t = useOfficeCopy()
  const { toast } = useToast()
  const { saveBranch } = useOffice()
  const formRef = useRef<HTMLFormElement>(null)

  const [values, setValues] = useState<BranchFormValues>(() =>
    branch ? branchToForm(branch) : emptyBranchForm(),
  )
  const [active, setActive] = useState(branch?.active ?? true)
  const [errors, setErrors] = useState<BranchErrors>({})
  const [submitError, setSubmitError] = useState('')
  const [saving, setSaving] = useState(false)

  const editing = branch !== null
  const copy = t.branches.form

  const set = <Key extends keyof BranchFormValues>(key: Key, value: string) => {
    setValues((current) => ({ ...current, [key]: value }))
    setErrors((current) => ({ ...current, [key]: undefined }))
  }

  const text = (key: keyof BranchFormValues, label: string, extra?: { hint?: string }) => (
    <Field
      id={`branch-${key}`}
      label={label}
      value={values[key]}
      onChange={(event) => set(key, event.target.value)}
      error={errors[key]}
      hint={extra?.hint}
      required
    />
  )

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setSubmitError('')

    const found = validateBranch(values, t.validation)
    setErrors(found)

    if (Object.keys(found).length > 0) {
      window.requestAnimationFrame(() => {
        formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus()
      })
      return
    }

    setSaving(true)
    try {
      const saved = await saveBranch(formToBranchInput(values, active), branch?.id)
      toast({
        title: editing ? t.branches.toast.updated : t.branches.toast.added,
        description: saved.name.en === saved.name.ar ? saved.name.en : `${saved.name.en} · ${saved.name.ar}`,
      })
      onClose()
    } catch (caught) {
      setSubmitError(officeErrorMessage(caught, t.errors))
    } finally {
      setSaving(false)
    }
  }

  return (
    <form ref={formRef} onSubmit={handleSubmit} noValidate className="space-y-6">
      <p className="text-[12px] leading-relaxed text-ink/55">
        {editing ? copy.editIntro : copy.addIntro}
      </p>

      <div className="grid gap-x-5 gap-y-6 sm:grid-cols-2">
        {text('nameEn', copy.nameEn)}
        {text('nameAr', copy.nameAr)}
        {text('cityEn', copy.cityEn)}
        {text('cityAr', copy.cityAr)}
        {text('addressEn', copy.addressEn)}
        {text('addressAr', copy.addressAr)}
        {text('phone', copy.phone, { hint: copy.phoneHint })}
        {text('email', copy.email)}
        {text('managerName', copy.manager)}
        <span aria-hidden="true" className="hidden sm:block" />
        {text('openingHoursEn', copy.hoursEn)}
        {text('openingHoursAr', copy.hoursAr)}
      </div>

      <div>
        <Checkbox id="branch-active" checked={active} onChange={(event) => setActive(event.target.checked)}>
          {copy.active}
        </Checkbox>
        <p className="mt-2 ps-8 text-[11px] leading-relaxed text-ink/40">{copy.activeHint}</p>
      </div>

      {submitError && (
        <p
          role="alert"
          className="border-s-2 border-clay bg-clay/[0.045] px-3 py-2.5 text-[11px] leading-relaxed text-clay"
        >
          {submitError}
        </p>
      )}

      <div className="flex flex-wrap justify-end gap-3">
        <Button variant="outline" onClick={onClose} disabled={saving}>
          {t.common.cancel}
        </Button>
        <Button type="submit" disabled={saving}>
          {saving ? copy.saving : editing ? copy.submitEdit : copy.submitAdd}
        </Button>
      </div>
    </form>
  )
}

export function BranchFormModal({ open, branch = null, session = 0, onClose }: BranchFormModalProps) {
  const t = useOfficeCopy()

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={branch ? t.branches.form.editTitle : t.branches.form.addTitle}
    >
      <BranchForm key={`${branch?.id ?? 'new'}-${session}`} branch={branch} onClose={onClose} />
    </Modal>
  )
}
