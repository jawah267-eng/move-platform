import { useEffect, useState, type FormEvent } from 'react'
import {
  AlertTriangle,
  ArrowLeft,
  Camera,
  CarFront,
  CheckCircle2,
  Clock3,
  FileText,
  Fuel,
  Gauge,
  MapPin,
  ShieldCheck,
} from 'lucide-react'
import {
  useLocation,
  useNavigate,
  useParams,
  useSearchParams,
} from 'react-router-dom'

import { rt } from '../strings'
import { StoredImage } from '@/components/ui/StoredImage'
import { STORAGE_BUCKETS, validateUploadFile } from '@/lib/storage'
import { useRental } from '../RentalContext'
import { RentalLoading, useGuestRedirect } from '../components/RentalState'
import {
  createInspectionReport,
  fetchInspectionReport,
} from '../rentalService'
import type { InspectionReport } from '../types'

type HandoverReport = {
  odometer?: unknown
  fuel?: unknown
  dateTime?: unknown
  location?: unknown
  damages?: unknown
  notes?: unknown
  photos?: unknown
  photoCount?: unknown
}

type RentalFlowState = {
  bookingId?: string
  contractNumber?: string
  renter?: Record<string, string>
  renterType?: string
  renterApproved?: boolean
  officeApproved?: boolean
  renterApprovalTime?: string | null
  officeApprovalTime?: string | null
  handoverReport?: HandoverReport
}

type ReturnForm = {
  odometer: string
  fuel: string
  dateTime: string
  location: string
  damages: string
  notes: string
}

type ReturnPhotoSlotKey =
  | 'front'
  | 'rear'
  | 'leftSide'
  | 'rightSide'
  | 'frontLeft'
  | 'frontRight'
  | 'rearLeft'
  | 'rearRight'
  | 'odometer'
  | 'fuelGauge'

type ReturnPhotoSelection = Record<ReturnPhotoSlotKey, File | null>

type ReturnPhotoSlot = {
  key: ReturnPhotoSlotKey
  title: string
  hint: string
}

type PhotoDigest = {
  key: ReturnPhotoSlotKey
  label: string
  name: string
  size: number
  sha256: string
}

type ReturnReportSnapshot = {
  contractNumber: string
  carId: string
  odometer: number
  fuel: number
  dateTime: string
  location: string
  damages: string
  notes: string
  photos: PhotoDigest[]
  createdAt: string
}

const inputClassName =
  'w-full rounded-xl border border-stone bg-white px-4 py-3 text-ink outline-none transition focus:border-sage'

const labelClassName = 'mb-2 flex items-center gap-2 text-sm font-medium text-ink'

// Keep the same ten photo positions and labels used in the handover report.
const returnPhotoSlots: ReturnPhotoSlot[] = [
  { key: 'front', ...rt.handoverReport.photoSlots.front },
  { key: 'rear', ...rt.handoverReport.photoSlots.rear },
  { key: 'leftSide', ...rt.handoverReport.photoSlots.leftSide },
  { key: 'rightSide', ...rt.handoverReport.photoSlots.rightSide },
  { key: 'frontLeft', ...rt.handoverReport.photoSlots.frontLeft },
  { key: 'frontRight', ...rt.handoverReport.photoSlots.frontRight },
  { key: 'rearLeft', ...rt.handoverReport.photoSlots.rearLeft },
  { key: 'rearRight', ...rt.handoverReport.photoSlots.rearRight },
  { key: 'odometer', ...rt.handoverReport.photoSlots.odometer },
  { key: 'fuelGauge', ...rt.handoverReport.photoSlots.fuelGauge },
]

const emptyReturnPhotos: ReturnPhotoSelection = {
  front: null,
  rear: null,
  leftSide: null,
  rightSide: null,
  frontLeft: null,
  frontRight: null,
  rearLeft: null,
  rearRight: null,
  odometer: null,
  fuelGauge: null,
}

function getLocalDateTime() {
  const now = new Date()
  const localDate = new Date(now.getTime() - now.getTimezoneOffset() * 60000)

  return localDate.toISOString().slice(0, 16)
}

function canonicalize(value: unknown): string {
  if (value === null || typeof value !== 'object') {
    return JSON.stringify(value) ?? 'null'
  }

  if (Array.isArray(value)) {
    return `[${value.map(canonicalize).join(',')}]`
  }

  const object = value as Record<string, unknown>

  return `{${Object.keys(object)
    .sort()
    .map(
      (key) =>
        `${JSON.stringify(key)}:${canonicalize(object[key])}`,
    )
    .join(',')}}`
}

async function sha256Hex(value: string | ArrayBuffer): Promise<string> {
  const data =
    typeof value === 'string'
      ? (new TextEncoder().encode(value) as BufferSource)
      : value

  const digest = await crypto.subtle.digest('SHA-256', data)

  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('')
}

async function hashFile(file: File): Promise<string> {
  return sha256Hex(await file.arrayBuffer())
}

async function hashReport(report: ReturnReportSnapshot): Promise<string> {
  return sha256Hex(canonicalize(report))
}

function formatDateTime(value: string) {
  return new Date(value).toLocaleString('ar-SY', {
    dateStyle: 'medium',
    timeStyle: 'short',
  })
}

function formatNumber(value: number) {
  return value.toLocaleString('ar-SY')
}

function hasValidNumber(value: unknown): value is number | string {
  return (
    value !== null &&
    value !== undefined &&
    value !== '' &&
    Number.isFinite(Number(value))
  )
}

function formatOdometer(value: unknown) {
  if (!hasValidNumber(value)) {
    return rt.returnReport.notRecorded
  }

  return `${formatNumber(Number(value))} ${rt.returnReport.kilometers}`
}

function formatFuel(value: unknown) {
  if (!hasValidNumber(value)) {
    return rt.returnReport.notRecorded
  }

  return `${Number(value)}${rt.returnReport.percent}`
}

export default function ReturnReportPage() {
  const { carId = '' } = useParams()
  const [searchParams] = useSearchParams()
  const location = useLocation()
  const navigate = useNavigate()

  const flowState = (location.state ?? {}) as RentalFlowState
  const guestPending = useGuestRedirect()
  const { bookings } = useRental()
  const bookingId =
    flowState.bookingId ??
    bookings.find(
      (booking) =>
        booking.carId === carId &&
        booking.status !== 'CANCELLED' &&
        booking.status !== 'CLOSED',
    )?.id

  // Baseline comes from the saved handover inspection when navigation state
  // does not carry it; the saved return report (if any) is shown as-is.
  const [savedHandover, setSavedHandover] = useState<InspectionReport | null>(null)
  const [savedReturn, setSavedReturn] = useState<InspectionReport | null>(null)
  const [savedLoaded, setSavedLoaded] = useState(false)
  useEffect(() => {
    if (!bookingId) {
      setSavedLoaded(true)
      return
    }
    let cancelled = false
    Promise.all([
      fetchInspectionReport(bookingId, 'handover').catch(() => null),
      fetchInspectionReport(bookingId, 'return').catch(() => null),
    ])
      .then(([handover, returnReport]) => {
        if (cancelled) return
        setSavedHandover(handover)
        setSavedReturn(returnReport)
      })
      .finally(() => {
        if (!cancelled) setSavedLoaded(true)
      })
    return () => {
      cancelled = true
    }
  }, [bookingId])

  const handoverReport =
    flowState.handoverReport ??
    (savedHandover
      ? { odometer: savedHandover.mileage, fuel: savedHandover.energyLevel }
      : undefined)

  const hasValidFlow = Boolean(
    bookingId &&
      flowState.contractNumber &&
      flowState.renter?.fullName &&
      flowState.renterApproved &&
      handoverReport,
  )

  const handoverOdometer = handoverReport?.odometer
  const handoverFuel = handoverReport?.fuel

  const [form, setForm] = useState<ReturnForm>({
    odometer: '',
    fuel: '100',
    dateTime: getLocalDateTime(),
    location: '',
    damages: '',
    notes: '',
  })

  const [photos, setPhotos] = useState<ReturnPhotoSelection>(emptyReturnPhotos)
  const [isProcessing, setIsProcessing] = useState(false)
  const [error, setError] = useState('')

  const [originalReport, setOriginalReport] =
    useState<ReturnReportSnapshot | null>(null)

  const [visibleReport, setVisibleReport] =
    useState<ReturnReportSnapshot | null>(null)

  const [originalHash, setOriginalHash] = useState('')
  const [currentHash, setCurrentHash] = useState('')

  const query = searchParams.toString()

  const handoverUrl = `/renter/handover/${carId}${
    query ? `?${query}` : ''
  }`

  const updateForm = (key: keyof ReturnForm, value: string) => {
    setForm((current) => ({
      ...current,
      [key]: value,
    }))
  }

  const handlePhotoChange = (key: ReturnPhotoSlotKey, file: File | null) => {
    setPhotos((current) => ({
      ...current,
      [key]: file,
    }))
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError('')

    const missingPhoto = returnPhotoSlots.some((slot) => !photos[slot.key])

    if (missingPhoto) {
      setError(rt.handoverReport.allPhotosRequired)
      return
    }

    const selectedPhotos = returnPhotoSlots.map((slot) => ({
      ...slot,
      file: photos[slot.key] as File,
    }))

    for (const { file } of selectedPhotos) {
      const invalid = validateUploadFile(file, 'image')
      if (invalid) {
        setError(
          invalid === 'file_too_large'
            ? rt.common.photoTooLarge
            : rt.common.unsupportedPhoto,
        )
        return
      }
    }

    const odometer = Number(form.odometer)

    if (!Number.isFinite(odometer) || odometer < 0) {
      setError(rt.returnReport.invalidOdometer)
      return
    }

    if (
      typeof crypto === 'undefined' ||
      !crypto.subtle
    ) {
      setError(rt.returnReport.unsupportedCrypto)
      return
    }

    setIsProcessing(true)

    try {
      const photoDigests: PhotoDigest[] = await Promise.all(
        selectedPhotos.map(async ({ key, title, file }) => ({
          key,
          label: title,
          name: file.name,
          size: file.size,
          sha256: await hashFile(file),
        })),
      )

      const snapshot: ReturnReportSnapshot = {
        contractNumber: flowState.contractNumber!,
        carId,
        odometer,
        fuel: Number(form.fuel),
        dateTime: form.dateTime,
        location: form.location.trim(),
        damages: form.damages.trim(),
        notes: form.notes.trim(),
        photos: photoDigests,
        createdAt: new Date().toISOString(),
      }

      const digest = await hashReport(snapshot)

      setOriginalReport(snapshot)
      setVisibleReport(snapshot)
      setOriginalHash(digest)
      setCurrentHash(digest)

      if (bookingId) {
        const saved = await createInspectionReport({
          bookingId,
          kind: 'return',
          inspector: flowState.renter?.fullName || 'Renter',
          mileage: odometer,
          energyLevel: Number(form.fuel) || 0,
          inspectedAt: form.dateTime,
          location: form.location.trim(),
          damagesText: form.damages.trim(),
          notes: form.notes.trim(),
          // The File objects ride along for the storage upload; they stay
          // out of the snapshot so the integrity hash shape is unchanged.
          photos: photoDigests.map((photo, index) => ({
            key: photo.key,
            label: photo.label,
            fileName: photo.name,
            sha256: photo.sha256,
            file: selectedPhotos[index].file,
          })),
        })
        setSavedReturn(saved)
      }
    } catch {
      setError(rt.common.saveError)
    } finally {
      setIsProcessing(false)
    }
  }

  const simulateTampering = async () => {
    if (!visibleReport) return

    const modifiedReport: ReturnReportSnapshot = {
      ...visibleReport,
      odometer: visibleReport.odometer + 1000,
    }

    const modifiedHash = await hashReport(modifiedReport)

    setVisibleReport(modifiedReport)
    setCurrentHash(modifiedHash)
  }

  const restoreOriginal = () => {
    if (!originalReport) return

    setVisibleReport(originalReport)
    setCurrentHash(originalHash)
  }

  const integrityValid = Boolean(
    originalHash && currentHash === originalHash,
  )

  const distanceDriven =
    visibleReport && hasValidNumber(handoverOdometer)
      ? visibleReport.odometer - Number(handoverOdometer)
      : null

  /* Stored photos from the saved report (threaded via savedReturn so the
     hashed local snapshot — and its integrity check — stays intact). */
  const savedImages = [...(savedReturn?.images ?? [])].sort(
    (a, b) => a.position - b.position,
  )

  if (guestPending || !savedLoaded) return <RentalLoading />

  if (!hasValidFlow) {
    return (
      <main
        dir="rtl"
        className="min-h-screen bg-ivory px-4 py-12 text-ink"
      >
        <div className="mx-auto max-w-2xl rounded-3xl border border-sand bg-linen p-8 text-center shadow-sm">
          <AlertTriangle className="mx-auto mb-4 h-10 w-10 text-copper" />

          <h1 className="font-display text-3xl text-forest">
            {rt.returnReport.guardTitle}
          </h1>

          <p className="mt-4 leading-8 text-ink/70">
            {rt.returnReport.guardDescription}
          </p>

          <button
            type="button"
            onClick={() =>
              navigate(handoverUrl, { state: flowState })
            }
            className="mt-6 inline-flex items-center gap-2 rounded-full bg-forest px-6 py-3 text-linen transition hover:bg-sage"
          >
            <ArrowLeft size={18} />
            {rt.returnReport.guardButton}
          </button>
        </div>
      </main>
    )
  }

  return (
    <main
      dir="rtl"
      className="min-h-screen bg-ivory px-4 py-10 text-ink"
    >
      <div className="mx-auto max-w-5xl space-y-7">

        <p role="status" className="rounded-xl border border-stone/70 bg-linen px-4 py-3 text-sm text-olive">
          {savedReturn
            ? `${rt.common.inspectionSaved} ${new Date(savedReturn.inspectedAt).toLocaleString('ar-SY')} · ${savedReturn.mileage} ${rt.returnReport.kilometers}`
            : rt.common.noInspectionYet}
        </p>

        {/* Page Header */}
        <header className="space-y-4">
          <button
            type="button"
            onClick={() =>
              navigate(handoverUrl, { state: flowState })
            }
            className="inline-flex items-center gap-2 text-sm text-sage transition hover:text-forest"
          >
            <ArrowLeft size={17} />
            {rt.returnReport.backToHandover}
          </button>

          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-sm font-medium tracking-wide text-copper">
                {rt.returnReport.eyebrow}
              </p>

              <h1 className="mt-2 font-display text-4xl text-forest sm:text-5xl">
                {rt.returnReport.title}
              </h1>

              <p className="mt-3 max-w-2xl leading-8 text-ink/65">
                {rt.returnReport.description}
              </p>
            </div>

            <div className="rounded-2xl border border-sand bg-linen px-5 py-3">
              <p className="text-xs text-ink/50">
                {rt.returnReport.contractNumber}
              </p>

              <p className="mt-1 font-semibold text-forest">
                {flowState.contractNumber}
              </p>
            </div>
          </div>
        </header>

        {/* Vehicle and Renter */}
        <section className="grid gap-4 sm:grid-cols-2">
          <div className="rounded-3xl border border-sand bg-linen p-5">
            <div className="flex items-center gap-3">
              <CarFront className="text-sage" size={22} />
              <h2 className="font-semibold text-forest">
                {rt.returnReport.vehicleData}
              </h2>
            </div>

            <p className="mt-4 text-sm text-ink/55">
              {rt.returnReport.vehicleId}
            </p>

            <p className="mt-1 font-medium">{carId}</p>
          </div>

          <div className="rounded-3xl border border-sand bg-linen p-5">
            <div className="flex items-center gap-3">
              <FileText className="text-sage" size={22} />
              <h2 className="font-semibold text-forest">
                {rt.returnReport.renterData}
              </h2>
            </div>

            <p className="mt-4 text-sm text-ink/55">
              {rt.returnReport.renterName}
            </p>

            <p className="mt-1 font-medium">
              {flowState.renter?.fullName}
            </p>
          </div>
        </section>

        {/* Handover Baseline */}
        <section className="rounded-3xl border border-sand bg-linen p-6">
          <div className="flex items-center gap-3">
            <CheckCircle2 className="text-sage" size={22} />

            <h2 className="text-lg font-semibold text-forest">
              {rt.returnReport.baselineTitle}
            </h2>
          </div>

          <p className="mt-2 text-sm leading-7 text-ink/55">
            {rt.returnReport.baselineDescription}
          </p>

          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <div className="rounded-2xl bg-white/70 p-4">
              <div className="flex items-center gap-2 text-sm text-ink/55">
                <Gauge size={17} />
                {rt.returnReport.baselineOdometer}
              </div>

              <p className="mt-2 text-2xl font-semibold text-forest">
                {formatOdometer(handoverOdometer)}
              </p>
            </div>

            <div className="rounded-2xl bg-white/70 p-4">
              <div className="flex items-center gap-2 text-sm text-ink/55">
                <Fuel size={17} />
                {rt.returnReport.baselineFuel}
              </div>

              <p className="mt-2 text-2xl font-semibold text-forest">
                {formatFuel(handoverFuel)}
              </p>
            </div>
          </div>
        </section>

        {/* Return Form */}
        <form
          onSubmit={handleSubmit}
          className="space-y-6 rounded-3xl border border-sand bg-linen p-6 sm:p-8"
        >
          <div>
            <p className="text-sm font-medium text-copper">
              {rt.returnReport.inspectionEyebrow}
            </p>

            <h2 className="mt-1 font-display text-3xl text-forest">
              {rt.returnReport.inspectionTitle}
            </h2>
          </div>

          {/* Odometer and Fuel */}
          <div className="grid gap-5 sm:grid-cols-2">
            <label className="block">
              <span className={labelClassName}>
                <Gauge size={17} />
                {rt.returnReport.odometer}
              </span>

              <input
                type="number"
                min="0"
                required
                value={form.odometer}
                onChange={(event) =>
                  updateForm('odometer', event.target.value)
                }
                placeholder={rt.returnReport.odometerPlaceholder}
                className={inputClassName}
              />
            </label>

            <label className="block">
              <span className={labelClassName}>
                <Fuel size={17} />
                {rt.returnReport.fuel}
              </span>

              <select
                required
                value={form.fuel}
                onChange={(event) =>
                  updateForm('fuel', event.target.value)
                }
                className={inputClassName}
              >
                <option value="0">
                  {rt.returnReport.fuelOptions.empty}
                </option>

                <option value="25">
                  {rt.returnReport.fuelOptions.quarter}
                </option>

                <option value="50">
                  {rt.returnReport.fuelOptions.half}
                </option>

                <option value="75">
                  {rt.returnReport.fuelOptions.threeQuarters}
                </option>

                <option value="100">
                  {rt.returnReport.fuelOptions.full}
                </option>
              </select>
            </label>
          </div>

          {/* Date and Location */}
          <div className="grid gap-5 sm:grid-cols-2">
            <label className="block">
              <span className={labelClassName}>
                <Clock3 size={17} />
                {rt.returnReport.dateTime}
              </span>

              <input
                type="datetime-local"
                required
                value={form.dateTime}
                onChange={(event) =>
                  updateForm('dateTime', event.target.value)
                }
                className={inputClassName}
              />
            </label>

            <label className="block">
              <span className={labelClassName}>
                <MapPin size={17} />
                {rt.returnReport.location}
              </span>

              <input
                type="text"
                required
                value={form.location}
                onChange={(event) =>
                  updateForm('location', event.target.value)
                }
                placeholder={rt.returnReport.locationPlaceholder}
                className={inputClassName}
              />

              <span className="mt-1 block text-xs text-ink/45">
                {rt.returnReport.locationHint}
              </span>
            </label>
          </div>

          {/* Photos: use the same ten positions as the handover report. */}
          <section className="space-y-4">
            <div>
              <h3 className={labelClassName}>
                <Camera size={18} />
                {rt.returnReport.photos}
              </h3>
              <p className="text-sm leading-7 text-ink/60">
                التقط صورة جديدة لكل زاوية من الزوايا العشر نفسها المستخدمة في محضر الاستلام، حتى يمكن مقارنة حالة السيارة عند الاستلام والإرجاع.
              </p>
              <p className="mt-2 text-xs font-medium text-sage">
                {rt.returnReport.selectedPhotos}:{' '}
                {returnPhotoSlots.filter((slot) => photos[slot.key] !== null).length}/10
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              {returnPhotoSlots.map((slot, index) => {
                const selectedPhoto = photos[slot.key]

                return (
                  <div
                    key={slot.key}
                    className="rounded-2xl border border-sand bg-white/70 p-4"
                  >
                    <div className="mb-3 flex items-start gap-3">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-sage/10 text-sm font-semibold text-sage">
                        {index + 1}
                      </span>
                      <div className="min-w-0">
                        <h4 className="font-semibold text-forest">
                          {slot.title}
                        </h4>
                        <p className="mt-1 text-xs leading-6 text-ink/55">
                          {slot.hint}
                        </p>
                      </div>
                    </div>

                    <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-stone bg-linen px-3 py-3 text-sm font-medium text-forest transition hover:border-sage">
                      <Camera size={17} />
                      {rt.handoverReport.photoUploadLabel}
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        capture="environment"
                        onChange={(event) => {
                          const file =
                            event.currentTarget.files?.[0] ?? null
                          if (file) {
                            const invalid = validateUploadFile(
                              file,
                              'image',
                            )
                            if (invalid) {
                              setError(
                                invalid === 'file_too_large'
                                  ? rt.common.photoTooLarge
                                  : rt.common.unsupportedPhoto,
                              )
                              event.currentTarget.value = ''
                              handlePhotoChange(slot.key, null)
                              return
                            }
                            setError('')
                          }
                          handlePhotoChange(slot.key, file)
                        }}
                        className="sr-only"
                      />
                    </label>

                    <p className="mt-2 truncate text-xs text-ink/55">
                      {selectedPhoto?.name ?? 'لم يتم اختيار صورة بعد'}
                    </p>
                  </div>
                )
              })}
            </div>
          </section>

          {/* Damages */}
          <label className="block">
            <span className="mb-2 block text-sm font-medium">
              {rt.returnReport.damages}
            </span>

            <textarea
              rows={4}
              value={form.damages}
              onChange={(event) =>
                updateForm('damages', event.target.value)
              }
              placeholder={rt.returnReport.damagesPlaceholder}
              className={`${inputClassName} resize-y`}
            />
          </label>

          {/* Notes */}
          <label className="block">
            <span className="mb-2 block text-sm font-medium">
              {rt.returnReport.notes}
            </span>

            <textarea
              rows={3}
              value={form.notes}
              onChange={(event) =>
                updateForm('notes', event.target.value)
              }
              placeholder={rt.returnReport.notesPlaceholder}
              className={`${inputClassName} resize-y`}
            />
          </label>

          {error && (
            <div className="flex items-start gap-2 rounded-xl border border-clay/20 bg-clay/5 p-4 text-sm text-clay">
              <AlertTriangle
                size={18}
                className="mt-0.5 shrink-0"
              />

              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={isProcessing}
            className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-forest px-6 py-4 font-medium text-linen transition hover:bg-sage disabled:cursor-not-allowed disabled:opacity-60"
          >
            <ShieldCheck size={19} />

            {isProcessing
              ? rt.returnReport.creatingReport
              : rt.returnReport.createReport}
          </button>
        </form>

        {/* Return Report Preview */}
        {visibleReport && (
          <section className="space-y-6 rounded-3xl border border-sand bg-linen p-6 sm:p-8">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-sm font-medium text-copper">
                  {rt.returnReport.eyebrow}
                </p>

                <h2 className="mt-1 font-display text-3xl text-forest">
                  {rt.returnReport.reportSummary}
                </h2>
              </div>

              <div className="inline-flex items-center gap-2 self-start rounded-full bg-sage/10 px-4 py-2 text-sm font-medium text-sage">
                <CheckCircle2 size={17} />
                {rt.returnReport.reportCreated}
              </div>
            </div>

            {/* Report Details */}
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-2xl bg-white/70 p-4">
                <p className="text-sm text-ink/50">
                  {rt.returnReport.returnOdometer}
                </p>

                <p className="mt-2 text-xl font-semibold text-forest">
                  {formatOdometer(visibleReport.odometer)}
                </p>
              </div>

              <div className="rounded-2xl bg-white/70 p-4">
                <p className="text-sm text-ink/50">
                  {rt.returnReport.returnFuel}
                </p>

                <p className="mt-2 text-xl font-semibold text-forest">
                  {formatFuel(visibleReport.fuel)}
                </p>
              </div>

              <div className="rounded-2xl bg-white/70 p-4">
                <p className="text-sm text-ink/50">
                  {rt.returnReport.returnDateTime}
                </p>

                <p className="mt-2 font-medium text-forest">
                  {formatDateTime(visibleReport.dateTime)}
                </p>
              </div>

              <div className="rounded-2xl bg-white/70 p-4">
                <p className="text-sm text-ink/50">
                  {rt.returnReport.returnLocation}
                </p>

                <p className="mt-2 font-medium text-forest">
                  {visibleReport.location}
                </p>
              </div>
            </div>

            {/* Handover Comparison */}
            <div className="rounded-2xl border border-sand bg-white/60 p-5">
              <h3 className="font-semibold text-forest">
                {rt.returnReport.comparisonTitle}
              </h3>

              <div className="mt-4 grid gap-4 sm:grid-cols-3">
                <div>
                  <p className="text-xs text-ink/50">
                    {rt.returnReport.baselineOdometer}
                  </p>

                  <p className="mt-1 font-semibold">
                    {formatOdometer(handoverOdometer)}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-ink/50">
                    {rt.returnReport.returnOdometer}
                  </p>

                  <p className="mt-1 font-semibold">
                    {formatOdometer(visibleReport.odometer)}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-ink/50">
                    {rt.returnReport.distanceTravelled}
                  </p>

                  <p className="mt-1 font-semibold text-sage">
                    {distanceDriven !== null && distanceDriven >= 0
                      ? formatOdometer(distanceDriven)
                      : rt.returnReport.notRecorded}
                  </p>
                </div>
              </div>

              {distanceDriven !== null && distanceDriven < 0 && (
                <p className="mt-3 flex items-start gap-2 text-sm text-clay">
                  <AlertTriangle
                    size={16}
                    className="mt-0.5 shrink-0"
                  />
                  {rt.returnReport.invalidDistance}
                </p>
              )}
            </div>

            {/* Damages and Notes */}
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-2xl bg-white/70 p-4">
                <p className="text-sm font-semibold text-forest">
                  {rt.returnReport.damages}
                </p>

                <p className="mt-2 whitespace-pre-wrap text-sm leading-7 text-ink/70">
                  {visibleReport.damages || rt.returnReport.noDamages}
                </p>
              </div>

              <div className="rounded-2xl bg-white/70 p-4">
                <p className="text-sm font-semibold text-forest">
                  {rt.returnReport.notes}
                </p>

                <p className="mt-2 whitespace-pre-wrap text-sm leading-7 text-ink/70">
                  {visibleReport.notes || rt.returnReport.noNotes}
                </p>
              </div>
            </div>

            {/* Photo Hashes */}
            <div className="rounded-2xl border border-sand bg-white/60 p-5">
              <h3 className="font-semibold text-forest">
                {rt.returnReport.integrityPhotosTitle}
              </h3>

              <div className="mt-4 space-y-3">
                {visibleReport.photos.map((photo, index) => (
                  <div
                    key={photo.key}
                    className="rounded-xl bg-linen p-3"
                  >
                    {savedImages[index]?.storagePath &&
                      savedImages[index].src ===
                        `sha256:${photo.sha256}` && (
                        <StoredImage
                          bucket={STORAGE_BUCKETS.inspectionPhotos}
                          path={savedImages[index].storagePath}
                          alt={photo.label}
                          className="mb-3 aspect-[4/3] w-full rounded-lg object-cover"
                        />
                      )}
                    <p className="text-sm font-semibold text-forest">
                      {photo.label}
                    </p>
                    <p className="mt-1 truncate text-xs text-ink/55">
                      {photo.name}
                    </p>

                    <p className="mt-2 break-all font-mono text-xs leading-6 text-ink/55">
                      SHA-256: {photo.sha256}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Digital Integrity */}
            <div className="rounded-3xl border border-sand bg-white/70 p-5 sm:p-6">
              <div className="flex items-center gap-3">
                <ShieldCheck
                  className={
                    integrityValid ? 'text-sage' : 'text-clay'
                  }
                  size={25}
                />

                <div>
                  <h3 className="font-semibold text-forest">
                    {rt.returnReport.integrityTitle}
                  </h3>

                  <p className="mt-1 text-sm text-ink/55">
                    {rt.returnReport.hashAlgorithm}
                  </p>
                </div>
              </div>

              <div
                className={`mt-4 rounded-xl p-4 text-sm font-semibold ${
                  integrityValid
                    ? 'bg-sage/10 text-sage'
                    : 'bg-clay/10 text-clay'
                }`}
              >
                {integrityValid
                  ? rt.returnReport.integrityValid
                  : rt.returnReport.integrityTampered}
              </div>

              <div className="mt-5 space-y-4">
                <div>
                  <p className="text-xs text-ink/50">
                    {rt.returnReport.originalHash}
                  </p>

                  <p className="mt-2 break-all rounded-xl bg-linen p-3 font-mono text-xs leading-6 text-ink/70">
                    {originalHash}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-ink/50">
                    {rt.returnReport.currentHash}
                  </p>

                  <p className="mt-2 break-all rounded-xl bg-linen p-3 font-mono text-xs leading-6 text-ink/70">
                    {currentHash}
                  </p>
                </div>

                <p className="text-xs text-ink/50">
                  {rt.returnReport.hashCreatedAt}:{' '}
                  {formatDateTime(visibleReport.createdAt)}
                </p>
              </div>

              <div className="mt-5 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={simulateTampering}
                  className="rounded-full border border-clay/40 px-5 py-3 text-sm font-medium text-clay transition hover:bg-clay/5"
                >
                  {rt.returnReport.simulateTampering}
                </button>

                <button
                  type="button"
                  onClick={restoreOriginal}
                  className="rounded-full border border-sage/40 px-5 py-3 text-sm font-medium text-sage transition hover:bg-sage/5"
                >
                  {rt.returnReport.restoreOriginal}
                </button>
              </div>
            </div>

            {/* Demo Disclaimer */}
            <div className="flex items-start gap-3 rounded-2xl border border-copper/20 bg-copper/5 p-4 text-sm leading-7 text-ink/65">
              <AlertTriangle
                className="mt-1 shrink-0 text-copper"
                size={19}
              />

              <p>{rt.returnReport.demoDisclaimer}</p>
            </div>

            <button
              type="button"
              onClick={() =>
                navigate(handoverUrl, { state: flowState })
              }
              className="inline-flex items-center gap-2 text-sm font-medium text-sage transition hover:text-forest"
            >
              <ArrowLeft size={17} />
              {rt.returnReport.backToHandover}
            </button>
          </section>
        )}
      </div>
    </main>
  )
}