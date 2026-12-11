import { useEffect, useRef, useState, type ChangeEvent } from 'react'
import { CheckCircle2, FileCheck2, ShieldCheck } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { useSignedStorageUrl } from '@/components/ui/StoredImage'
import { useToast } from '@/components/ui/Toast'
import { OfficeError } from '@/features/office/components/OfficeNotice'
import { OfficePageSkeleton } from '@/features/office/components/OfficeSkeleton'
import { useOffice } from '@/features/office/context/office-context'
import { useOfficeCopy } from '@/features/office/i18n/useOfficeCopy'
import {
  latestVerification,
  officeService,
  officeVerificationCurrent,
  vehicleVerificationCurrent,
  type OfficeVerificationRequest,
  type VerificationDocumentInput,
} from '@/features/office/services/officeService'
import type { OfficeVehicle } from '@/features/office/types/office.types'
import { useI18n } from '@/i18n/context'
import { STORAGE_BUCKETS, validateUploadFile } from '@/lib/storage'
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

function detailText(request: OfficeVerificationRequest | undefined, key: string): string {
  const value = request?.details[key]
  return typeof value === 'string' ? value : ''
}

function fieldsForVehicle(
  vehicle: OfficeVehicle | undefined,
  requests: OfficeVerificationRequest[],
): VehicleFields {
  const request = vehicle ? latestVerification(requests, 'vehicle', vehicle.id) : undefined
  if (request) {
    return {
      registrationNumber: detailText(request, 'registrationNumber'),
      chassisNumber: detailText(request, 'chassisNumber'),
      insuranceCompany: detailText(request, 'insuranceCompany'),
      insurancePolicyNumber: detailText(request, 'insurancePolicyNumber'),
      insuranceExpiresAt: detailText(request, 'insuranceExpiresAt'),
      registrationExpiresAt: detailText(request, 'registrationExpiresAt'),
    }
  }
  return {
    registrationNumber: vehicle?.plate ?? '',
    chassisNumber: '',
    insuranceCompany: '',
    insurancePolicyNumber: '',
    insuranceExpiresAt: '',
    registrationExpiresAt: '',
  }
}

export default function OfficeVerificationPage() {
  const { vehicles, office, loading: officeLoading } = useOffice()
  const officeCopy = useOfficeCopy()
  const { copy: t } = useI18n()
  const { toast } = useToast()
  const systemCopy = t.platform.admin.verificationSystem
  const [requests, setRequests] = useState<OfficeVerificationRequest[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const [officeFields, setOfficeFields] = useState<OfficeFields>({
    officeName: '',
    ownerName: '',
    registrationNumber: '',
    registrationExpiresAt: '',
  })
  const officeFieldsSeeded = useRef(false)
  const [vehicleId, setVehicleId] = useState('')
  const [vehicleFields, setVehicleFields] = useState<VehicleFields>(() =>
    fieldsForVehicle(undefined, []),
  )
  const [officeDocument, setOfficeDocument] = useState<VerificationDocumentInput | null>(null)
  const [vehicleRegistrationDocument, setVehicleRegistrationDocument] =
    useState<VerificationDocumentInput | null>(null)
  const [vehicleInsuranceDocument, setVehicleInsuranceDocument] =
    useState<VerificationDocumentInput | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    officeService
      .listVerificationRequests()
      .then((list) => {
        if (cancelled) return
        setRequests(list)
        setLoadError(false)
      })
      .catch(() => {
        if (!cancelled) setLoadError(true)
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [attempt])

  const officeRequest = office
    ? latestVerification(requests, 'office', office.id)
    : undefined
  const selectedVehicle = vehicles.find((vehicle) => vehicle.id === vehicleId) ?? vehicles[0]
  const activeVehicleFields = vehicleId
    ? vehicleFields
    : fieldsForVehicle(selectedVehicle, requests)
  const vehicleRequest = selectedVehicle
    ? latestVerification(requests, 'vehicle', selectedVehicle.id)
    : undefined
  const officeApproved = office ? officeVerificationCurrent(requests, office.id) : false
  const vehicleApproved = Boolean(
    office &&
      selectedVehicle &&
      vehicleVerificationCurrent(requests, office.id, selectedVehicle),
  )

  // Seed the office form once, from the latest request or the office record.
  useEffect(() => {
    if (officeFieldsSeeded.current || loading || !office) return
    officeFieldsSeeded.current = true
    setOfficeFields(
      officeRequest
        ? {
            officeName: detailText(officeRequest, 'officeName'),
            ownerName: detailText(officeRequest, 'ownerName'),
            registrationNumber: detailText(officeRequest, 'registrationNumber'),
            registrationExpiresAt: detailText(officeRequest, 'registrationExpiresAt'),
          }
        : {
            officeName: office.name.en,
            ownerName: office.contactName,
            registrationNumber: '',
            registrationExpiresAt: '',
          },
    )
  }, [loading, office, officeRequest])

  useDocumentTitle(officeCopy.verification.title)

  const setOfficeField = (key: keyof OfficeFields, value: string) =>
    setOfficeFields((current) => ({ ...current, [key]: value }))
  const setVehicleField = (key: keyof VehicleFields, value: string) => {
    // Until a vehicle is picked explicitly the form shows the first car's
    // record; the first edit pins that car so the typed value sticks.
    if (!vehicleId && selectedVehicle) {
      setVehicleId(selectedVehicle.id)
      setVehicleFields({ ...activeVehicleFields, [key]: value })
      return
    }
    setVehicleFields((current) => ({ ...current, [key]: value }))
  }

  const chooseDocument =
    (
      kind: string,
      setter: (document: VerificationDocumentInput | null) => void,
    ) =>
    (event: ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0]
      event.target.value = ''
      if (!file) return
      const invalid = validateUploadFile(file, 'document')
      if (invalid === 'file_too_large') {
        setError(t.platform.account.identity.form.fileTooLarge)
        return
      }
      if (invalid) {
        setError(t.platform.account.identity.form.unsupportedFile)
        return
      }
      // The File is kept in state and uploaded by submitVerification once
      // the request row (and therefore its id) exists.
      setter({ kind, fileName: file.name, mediaType: file.type, file })
      setError('')
    }

  const mergeDocuments = (
    existing: { kind: string; fileName: string; storagePath: string | null }[],
    fresh: Array<VerificationDocumentInput | null>,
  ): VerificationDocumentInput[] => {
    const chosen = fresh.filter(
      (item): item is VerificationDocumentInput => item !== null,
    )
    // Documents not replaced by a fresh file carry over with the storage
    // path they were originally uploaded to.
    const kept = existing
      .filter((document) => !chosen.some((item) => item.kind === document.kind))
      .map((document) => ({
        kind: document.kind,
        fileName: document.fileName,
        mediaType: '',
        storagePath: document.storagePath,
      }))
    return [...chosen, ...kept]
  }

  const allFilled = (fields: Record<string, string>) =>
    Object.values(fields).every((value) => value.trim() !== '')

  const submit = async (
    kind: 'office' | 'vehicle',
    entityId: string,
    details: Record<string, unknown>,
    documents: VerificationDocumentInput[],
    requiredKinds: string[],
    fields: Record<string, string>,
    alreadyApproved: boolean,
  ) => {
    if (!office) return
    if (alreadyApproved) {
      toast({
        title: officeCopy.verification.approved,
        description: officeCopy.verification.submittedBody,
      })
      return
    }
    if (
      !allFilled(fields) ||
      !requiredKinds.every((required) =>
        documents.some((document) => document.kind === required),
      )
    ) {
      setError(officeCopy.verification.required)
      return
    }
    setBusy(true)
    setError('')
    try {
      const created = await officeService.submitVerification(
        kind,
        entityId,
        office.name.en,
        details,
        documents,
      )
      setRequests((current) => [created, ...current])
      toast({
        title: officeCopy.verification.submitted,
        description: officeCopy.verification.submittedBody,
      })
    } catch {
      setError(officeCopy.common.errorBody)
    } finally {
      setBusy(false)
    }
  }

  const submitOffice = () => {
    if (!office) return
    void submit(
      'office',
      office.id,
      { kind: 'office', officeId: office.id, ...officeFields },
      mergeDocuments(officeRequest?.documents ?? [], [officeDocument]),
      ['commercial_registration'],
      officeFields,
      officeApproved,
    )
  }

  const submitVehicle = () => {
    if (!office || !selectedVehicle) return
    void submit(
      'vehicle',
      selectedVehicle.id,
      {
        kind: 'vehicle',
        officeId: office.id,
        vehicleId: selectedVehicle.id,
        ownerName: officeFields.ownerName,
        make: selectedVehicle.make,
        model: selectedVehicle.model,
        year: selectedVehicle.year,
        plate: selectedVehicle.plate,
        ...activeVehicleFields,
      },
      mergeDocuments(vehicleRequest?.documents ?? [], [
        vehicleRegistrationDocument,
        vehicleInsuranceDocument,
      ]),
      ['vehicle_registration', 'vehicle_insurance'],
      activeVehicleFields,
      vehicleApproved,
    )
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

  if (officeLoading || loading) {
    return <OfficePageSkeleton />
  }

  if (loadError) {
    return (
      <OfficeError
        title={officeCopy.common.errorTitle}
        body={officeCopy.common.errorBody}
        retryLabel={officeCopy.common.retry}
        onRetry={() => {
          setLoading(true)
          setAttempt((current) => current + 1)
        }}
      />
    )
  }

  return (
    <div className="space-y-7">
      <header>
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="font-display text-4xl text-ink">{officeCopy.verification.title}</h1>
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
          viewLabel={officeCopy.verification.viewDocument}
          storagePath={officeDocument ? null : officeStoredDocument?.storagePath}
          onChange={chooseDocument('commercial_registration', setOfficeDocument)}
        />
        <Button type="button" className="mt-4" disabled={busy} onClick={submitOffice}>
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
              setVehicleFields(fieldsForVehicle(nextVehicle, requests))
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
                viewLabel={officeCopy.verification.viewDocument}
                storagePath={
                  vehicleRegistrationDocument
                    ? null
                    : vehicleStoredRegistration?.storagePath
                }
                onChange={chooseDocument('vehicle_registration', setVehicleRegistrationDocument)}
              />
              <UploadField
                label={systemCopy.documentKinds.vehicle_insurance}
                fileName={vehicleInsuranceDocument?.fileName ?? vehicleStoredInsurance?.fileName}
                hint={officeCopy.verification.fileHint}
                viewLabel={officeCopy.verification.viewDocument}
                storagePath={
                  vehicleInsuranceDocument ? null : vehicleStoredInsurance?.storagePath
                }
                onChange={chooseDocument('vehicle_insurance', setVehicleInsuranceDocument)}
              />
            </div>
            {!vehicleApproved && (
              <p className="mt-3 text-[11px] text-sage">{officeCopy.verification.locked}</p>
            )}
            <Button type="button" className="mt-4" disabled={busy} onClick={submitVehicle}>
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
  viewLabel,
  storagePath,
  onChange,
}: {
  label: string
  fileName?: string
  hint: string
  viewLabel: string
  /** Stored document's verification-documents path, when one exists. */
  storagePath?: string | null
  onChange: (event: ChangeEvent<HTMLInputElement>) => void
}) {
  const signedUrl = useSignedStorageUrl(STORAGE_BUCKETS.verificationDocuments, storagePath)
  return (
    <div className="mt-4 rounded-xl border border-dashed border-ink/20 bg-linen/60 p-4">
      <label className="block">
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
      {signedUrl && (
        <a
          href={signedUrl}
          target="_blank"
          rel="noreferrer"
          className="mt-2 inline-block text-[11px] font-medium text-forest underline-offset-2 hover:underline"
        >
          {viewLabel}
        </a>
      )}
    </div>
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
