import { useState, type ChangeEvent } from 'react'
import { CheckCircle2, FileCheck2, ShieldCheck } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { useToast } from '@/components/ui/Toast'
import { useAuth } from '@/features/auth/AuthContext'
import { useOffice } from '@/features/office/context/office-context'
import { mockOffice } from '@/features/office/data/mockOffice'
import { useOfficeCopy } from '@/features/office/i18n/useOfficeCopy'
import type { OfficeVehicle } from '@/features/office/types/office.types'
import { usePlatform } from '@/features/platform/PlatformContext'
import {
  getLatestVerification,
  isOfficeFleetVehicleVerificationCurrent,
  isOfficeVerificationCurrent,
} from '@/features/verification/services/verificationRules'
import {
  registerVerificationDocument,
  releaseVerificationDocumentPreview,
  submitVerification,
} from '@/features/verification/services/verificationService'
import type {
  VerificationDocument,
  VerificationDocumentKind,
  VerificationRequest,
} from '@/features/verification/types/verification'
import { useI18n } from '@/i18n/context'
import { useDocumentTitle } from '@/lib/useDocumentTitle'

type OfficeFields = {
  officeName: string
  ownerName: string
  registrationNumber: string
  registrationExpiresAt: string
}

type VehicleFields = {
  registrationNumber: string
  chassisNumber: string
  insuranceCompany: string
  insurancePolicyNumber: string
  insuranceExpiresAt: string
  registrationExpiresAt: string
}

function fieldsForVehicle(
  vehicle: OfficeVehicle | undefined,
  requests: VerificationRequest[],
): VehicleFields {
  const request = vehicle
    ? getLatestVerification(requests, 'vehicle', vehicle.id)
    : undefined
  if (request?.details.kind === 'vehicle') {
    return {
      registrationNumber: request.details.registrationNumber,
      chassisNumber: request.details.chassisNumber,
      insuranceCompany: request.details.insuranceCompany,
      insurancePolicyNumber: request.details.insurancePolicyNumber,
      insuranceExpiresAt: request.details.insuranceExpiresAt,
      registrationExpiresAt: request.details.registrationExpiresAt,
    }
  }
  return {
    registrationNumber: vehicle?.plate ?? '',
    chassisNumber: vehicle ? `MOCK-CHASSIS-${vehicle.id.toUpperCase()}` : '',
    insuranceCompany: 'AERA Demo Insurance',
    insurancePolicyNumber: vehicle ? `POL-${vehicle.id.toUpperCase()}` : '',
    insuranceExpiresAt: '2030-12-31',
    registrationExpiresAt: '2030-12-31',
  }
}

export default function OfficeVerificationPage() {
  const { vehicles } = useOffice()
  const { user } = useAuth()
  const { data } = usePlatform()
  const officeCopy = useOfficeCopy()
  const { copy: t } = useI18n()
  const { toast } = useToast()
  const systemCopy = t.platform.admin.verificationSystem
  const [officeFields, setOfficeFields] = useState<OfficeFields>(() => {
    const request = getLatestVerification(data.verificationRequests, 'office', mockOffice.id)
    return request?.details.kind === 'office'
      ? {
          officeName: request.details.officeName,
          ownerName: request.details.ownerName,
          registrationNumber: request.details.registrationNumber,
          registrationExpiresAt: request.details.registrationExpiresAt,
        }
      : {
          officeName: mockOffice.name.en,
          ownerName: mockOffice.contactName,
          registrationNumber: 'CR-TEST-VALID-001',
          registrationExpiresAt: '2030-12-31',
        }
  })
  const [vehicleId, setVehicleId] = useState('')
  const [vehicleFields, setVehicleFields] = useState<VehicleFields>(() =>
    fieldsForVehicle(vehicles[0], data.verificationRequests),
  )
  const [officeDocument, setOfficeDocument] = useState<VerificationDocument | null>(null)
  const [vehicleRegistrationDocument, setVehicleRegistrationDocument] =
    useState<VerificationDocument | null>(null)
  const [vehicleInsuranceDocument, setVehicleInsuranceDocument] =
    useState<VerificationDocument | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const officeRequest = getLatestVerification(data.verificationRequests, 'office', mockOffice.id)
  const selectedVehicle = vehicles.find((vehicle) => vehicle.id === vehicleId) ?? vehicles[0]
  const activeVehicleFields = vehicleId
    ? vehicleFields
    : fieldsForVehicle(selectedVehicle, data.verificationRequests)
  const vehicleRequest = selectedVehicle
    ? getLatestVerification(data.verificationRequests, 'vehicle', selectedVehicle.id)
    : undefined
  const officeApproved = isOfficeVerificationCurrent(data.verificationRequests, mockOffice.id)
  const vehicleApproved =
    Boolean(
      selectedVehicle &&
        isOfficeFleetVehicleVerificationCurrent(
          data.verificationRequests,
          mockOffice.id,
          selectedVehicle,
        ),
    )

  useDocumentTitle(officeCopy.verification.title)

  const setOfficeField = (key: keyof OfficeFields, value: string) =>
    setOfficeFields((current) => ({ ...current, [key]: value }))
  const setVehicleField = (key: keyof VehicleFields, value: string) =>
    setVehicleFields((current) => ({ ...current, [key]: value }))

  const chooseDocument =
    (kind: VerificationDocumentKind, setter: (document: VerificationDocument | null) => void) =>
    (event: ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0]
      event.target.value = ''
      if (!file) return
      const result = registerVerificationDocument(file, kind)
      if (!result.ok) {
        setError(
          result.code === 'file_too_large'
            ? t.platform.account.identity.form.fileTooLarge
            : t.platform.account.identity.form.unsupportedFile,
        )
        return
      }
      if (kind === 'commercial_registration' && officeDocument) {
        releaseVerificationDocumentPreview(officeDocument.id)
      }
      if (kind === 'vehicle_registration' && vehicleRegistrationDocument) {
        releaseVerificationDocumentPreview(vehicleRegistrationDocument.id)
      }
      if (kind === 'vehicle_insurance' && vehicleInsuranceDocument) {
        releaseVerificationDocumentPreview(vehicleInsuranceDocument.id)
      }
      setter(result.document)
      setError('')
    }

  const mergeDocuments = (
    existing: VerificationDocument[],
    fresh: Array<VerificationDocument | null>,
  ) => {
    const all = [...fresh.filter((item): item is VerificationDocument => item !== null), ...existing]
    return all.filter(
      (document, index) =>
        all.findIndex((candidate) => candidate.kind === document.kind) === index,
    )
  }

  const submitOffice = () => {
    const documents = mergeDocuments(officeRequest?.documents ?? [], [officeDocument])
    const result = submitVerification({
      kind: 'office',
      entityId: mockOffice.id,
      applicantId: user?.id ?? mockOffice.id,
      applicantName: mockOffice.name.en,
      details: {
        kind: 'office',
        officeId: mockOffice.id,
        ...officeFields,
      },
      documents,
    })
    handleResult(result)
  }

  const submitVehicle = () => {
    if (!selectedVehicle) return
    const documents = mergeDocuments(
      vehicleRequest?.documents ?? [],
      [vehicleRegistrationDocument, vehicleInsuranceDocument],
    )
    const result = submitVerification({
      kind: 'vehicle',
      entityId: selectedVehicle.id,
      applicantId: user?.id ?? mockOffice.id,
      applicantName: mockOffice.name.en,
      details: {
        kind: 'vehicle',
        officeId: mockOffice.id,
        vehicleId: selectedVehicle.id,
        ownerName: officeFields.ownerName,
        make: selectedVehicle.make,
        model: selectedVehicle.model,
        year: selectedVehicle.year,
        plate: selectedVehicle.plate,
        ...activeVehicleFields,
      },
      documents,
    })
    handleResult(result)
  }

  const handleResult = (result: ReturnType<typeof submitVerification>) => {
    setBusy(false)
    if (!result.ok) {
      if (result.code === 'already_approved') {
        toast({
          title: officeCopy.verification.approved,
          description: officeCopy.verification.submittedBody,
        })
        return
      }
      setError(officeCopy.verification.required)
      return
    }
    setError('')
    toast({
      title: officeCopy.verification.submitted,
      description: officeCopy.verification.submittedBody,
    })
  }

  const submitWithBusy = (action: () => void) => {
    setBusy(true)
    setError('')
    action()
  }

  const officeStoredDocument = officeRequest?.documents.find(
    (document) => document.kind === 'commercial_registration',
  )
  const vehicleStoredRegistration = vehicleRequest?.documents.find(
    (document) => document.kind === 'vehicle_registration',
  )
  const vehicleStoredInsurance = vehicleRequest?.documents.find(
    (document) => document.kind === 'vehicle_insurance',
  )

  return (
    <div className="space-y-7">
      <header>
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="font-display text-4xl text-ink">{officeCopy.verification.title}</h1>
          <span className="rounded-full bg-amber-100 px-3 py-1 text-[10px] font-semibold text-amber-900">
            {systemCopy.demoBadge}
          </span>
        </div>
        <p className="mt-2 max-w-3xl text-sm leading-6 text-ink/55">
          {officeCopy.verification.subtitle}
        </p>
        <p className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs leading-6 text-amber-900">
          {officeCopy.verification.demoHint}
        </p>
      </header>

      <section className="rounded-2xl border border-ink/10 bg-white p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <ShieldCheck className="size-5 text-sage" aria-hidden="true" />
            <h2 className="font-display text-2xl text-ink">{officeCopy.verification.officeSection}</h2>
          </div>
          <StatusBadge
            approved={officeApproved}
            label={officeCopy.verification.approved}
            pendingLabel={systemCopy.statuses.PENDING_REVIEW}
          />
        </div>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <Field label={officeCopy.verification.officeName} value={officeFields.officeName} onChange={(value) => setOfficeField('officeName', value)} />
          <Field label={officeCopy.verification.ownerName} value={officeFields.ownerName} onChange={(value) => setOfficeField('ownerName', value)} />
          <Field label={officeCopy.verification.registrationNumber} value={officeFields.registrationNumber} onChange={(value) => setOfficeField('registrationNumber', value)} />
          <Field label={officeCopy.verification.registrationExpiry} type="date" value={officeFields.registrationExpiresAt} onChange={(value) => setOfficeField('registrationExpiresAt', value)} />
        </div>
        <UploadField
          label={systemCopy.documentKinds.commercial_registration}
          fileName={officeDocument?.fileName ?? officeStoredDocument?.fileName}
          hint={officeCopy.verification.fileHint}
          onChange={chooseDocument('commercial_registration', setOfficeDocument)}
        />
        <Button type="button" className="mt-4" disabled={busy} onClick={() => submitWithBusy(submitOffice)}>
          <FileCheck2 className="size-4" aria-hidden="true" />
          {officeCopy.verification.submit}
        </Button>
      </section>

      <section className="rounded-2xl border border-ink/10 bg-white p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <CheckCircle2 className="size-5 text-sage" aria-hidden="true" />
            <h2 className="font-display text-2xl text-ink">{officeCopy.verification.vehicleSection}</h2>
          </div>
          <StatusBadge
            approved={vehicleApproved}
            label={officeCopy.verification.approved}
            pendingLabel={systemCopy.statuses.PENDING_REVIEW}
          />
        </div>
        <label className="mt-5 block">
          <span className="mb-1.5 block text-[11px] font-medium text-ink/65">
            {officeCopy.verification.vehicleSelect}
          </span>
          <select
            value={selectedVehicle?.id ?? ''}
            onChange={(event) => {
              const nextVehicle = vehicles.find((vehicle) => vehicle.id === event.target.value)
              setVehicleId(event.target.value)
              setVehicleFields(fieldsForVehicle(nextVehicle, data.verificationRequests))
              setVehicleRegistrationDocument(null)
              setVehicleInsuranceDocument(null)
              setError('')
            }}
            className="h-11 w-full rounded-xl border border-ink/15 bg-ivory px-3 text-sm text-ink outline-none focus:border-forest"
          >
            {vehicles.map((vehicle) => (
              <option key={vehicle.id} value={vehicle.id}>
                {vehicle.make} {vehicle.model} · {vehicle.plate}
              </option>
            ))}
          </select>
        </label>
        {selectedVehicle && (
          <>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <ReadOnlyField label={systemCopy.fields.vehicle} value={`${selectedVehicle.make} ${selectedVehicle.model} (${selectedVehicle.year}) · ${selectedVehicle.plate}`} />
              <Field label={officeCopy.verification.vehicleRegistrationNumber} value={activeVehicleFields.registrationNumber} onChange={(value) => setVehicleField('registrationNumber', value)} />
              <Field label={officeCopy.verification.chassisNumber} value={activeVehicleFields.chassisNumber} onChange={(value) => setVehicleField('chassisNumber', value)} />
              <Field label={officeCopy.verification.insuranceCompany} value={activeVehicleFields.insuranceCompany} onChange={(value) => setVehicleField('insuranceCompany', value)} />
              <Field label={officeCopy.verification.insurancePolicyNumber} value={activeVehicleFields.insurancePolicyNumber} onChange={(value) => setVehicleField('insurancePolicyNumber', value)} />
              <Field label={officeCopy.verification.registrationExpiry} type="date" value={activeVehicleFields.registrationExpiresAt} onChange={(value) => setVehicleField('registrationExpiresAt', value)} />
              <Field label={officeCopy.verification.insuranceExpiry} type="date" value={activeVehicleFields.insuranceExpiresAt} onChange={(value) => setVehicleField('insuranceExpiresAt', value)} />
            </div>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <UploadField
                label={systemCopy.documentKinds.vehicle_registration}
                fileName={vehicleRegistrationDocument?.fileName ?? vehicleStoredRegistration?.fileName}
                hint={officeCopy.verification.fileHint}
                onChange={chooseDocument('vehicle_registration', setVehicleRegistrationDocument)}
              />
              <UploadField
                label={systemCopy.documentKinds.vehicle_insurance}
                fileName={vehicleInsuranceDocument?.fileName ?? vehicleStoredInsurance?.fileName}
                hint={officeCopy.verification.fileHint}
                onChange={chooseDocument('vehicle_insurance', setVehicleInsuranceDocument)}
              />
            </div>
            {!vehicleApproved && (
              <p className="mt-3 text-[11px] text-sage">{officeCopy.verification.locked}</p>
            )}
            <Button type="button" className="mt-4" disabled={busy} onClick={() => submitWithBusy(submitVehicle)}>
              <FileCheck2 className="size-4" aria-hidden="true" />
              {officeCopy.verification.submit}
            </Button>
          </>
        )}
      </section>

      {error && <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-xs text-red-800">{error}</p>}
    </div>
  )
}

function Field({
  label,
  value,
  onChange,
  type = 'text',
}: {
  label: string
  value: string
  onChange: (value: string) => void
  type?: 'text' | 'date'
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-[11px] font-medium text-ink/65">{label}</span>
      <input
        type={type}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="h-11 w-full rounded-xl border border-ink/15 bg-ivory px-3 text-sm text-ink outline-none focus:border-forest"
      />
    </label>
  )
}

function ReadOnlyField({ label, value }: { label: string; value: string }) {
  return (
    <div className="block">
      <span className="mb-1.5 block text-[11px] font-medium text-ink/65">{label}</span>
      <p className="flex h-11 items-center rounded-xl border border-ink/10 bg-linen px-3 text-sm text-ink/70">
        {value}
      </p>
    </div>
  )
}

function UploadField({
  label,
  fileName,
  hint,
  onChange,
}: {
  label: string
  fileName?: string
  hint: string
  onChange: (event: ChangeEvent<HTMLInputElement>) => void
}) {
  return (
    <label className="mt-4 block rounded-xl border border-dashed border-ink/20 bg-linen/60 p-4">
      <span className="block text-xs font-medium text-ink">{label}</span>
      <span className="mt-1 block truncate text-[11px] text-ink/55">
        {fileName ?? hint}
      </span>
      <input
        type="file"
        accept="application/pdf,image/jpeg,image/png,image/webp"
        className="mt-3 block w-full text-[11px] text-ink/55 file:me-3 file:rounded-full file:border-0 file:bg-forest file:px-3 file:py-2 file:text-[10px] file:font-medium file:text-ivory"
        onChange={onChange}
      />
    </label>
  )
}

function StatusBadge({
  approved,
  label,
  pendingLabel,
}: {
  approved: boolean
  label: string
  pendingLabel: string
}) {
  return (
    <span
      className={`rounded-full px-3 py-1 text-[10px] font-medium ${
        approved ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
      }`}
    >
      {approved ? label : pendingLabel}
    </span>
  )
}
