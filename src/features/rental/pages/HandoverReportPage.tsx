
import { useEffect, useState, type FormEvent } from 'react'
import {
  AlertTriangle,
  ArrowLeft,
  Camera,
  CarFront,
  CheckCircle2,
  Clock3,
  Fuel,
  Gauge,
  MapPin,
  ShieldCheck,
} from 'lucide-react'
import {
  Link,
  useLocation,
  useParams,
  useSearchParams,
} from 'react-router-dom'

import { Button, ButtonLink } from '@/components/ui/Button'
import { Reveal } from '@/components/motion/Reveal'
import { StoredImage } from '@/components/ui/StoredImage'
import { STORAGE_BUCKETS, validateUploadFile } from '@/lib/storage'
import { useRental } from '../RentalContext'
import { RentalLoadError, RentalLoading, useGuestRedirect } from '../components/RentalState'
import { fmtDate } from '../format'
import { rt as copy } from '../strings'
import {
  createInspectionReport,
  fetchInspectionReport,
} from '../rentalService'
import type { InspectionReport } from '../types'

/* -------------------------------------------------------------------------- */
/* Types                                                                      */
/* -------------------------------------------------------------------------- */

type HandoverNavigationState = {
  bookingId?: string
  contractNumber?: string
  renter?: Record<string, string>
  renterType?: 'local' | 'foreign'
  renterApproved?: boolean
  officeApproved?: boolean
  renterApprovalTime?: string
  officeApprovalTime?: string
}

type HandoverPhoto = {
  key: string
  label: string
  fileName: string
  sha256: string
}

type HandoverData = {
  contractNumber: string
  carId: string
  carName: string
  renterName: string
  renterType: 'local' | 'foreign'
  city: string
  createdAt: string
  odometer: string
  fuel: string
  dateTime: string
  location: string
  damages: string
  notes: string
  photos: HandoverPhoto[]
}

type IntegrityState = {
  originalHash: string
  currentHash: string
  isValid: boolean
}

/* -------------------------------------------------------------------------- */
/* Vehicle Photo Checklist                                                    */
/* -------------------------------------------------------------------------- */

const handoverPhotoSlots = [
  {
    key: 'front',
    ...copy.handoverReport.photoSlots.front,
  },
  {
    key: 'rear',
    ...copy.handoverReport.photoSlots.rear,
  },
  {
    key: 'leftSide',
    ...copy.handoverReport.photoSlots.leftSide,
  },
  {
    key: 'rightSide',
    ...copy.handoverReport.photoSlots.rightSide,
  },
  {
    key: 'frontLeft',
    ...copy.handoverReport.photoSlots.frontLeft,
  },
  {
    key: 'frontRight',
    ...copy.handoverReport.photoSlots.frontRight,
  },
  {
    key: 'rearLeft',
    ...copy.handoverReport.photoSlots.rearLeft,
  },
  {
    key: 'rearRight',
    ...copy.handoverReport.photoSlots.rearRight,
  },
  {
    key: 'odometer',
    ...copy.handoverReport.photoSlots.odometer,
  },
  {
    key: 'fuelGauge',
    ...copy.handoverReport.photoSlots.fuelGauge,
  },
] as const

/* -------------------------------------------------------------------------- */
/* Hash Utilities                                                             */
/* -------------------------------------------------------------------------- */

function canonicalize(value: unknown): string {
  if (value === null || typeof value !== 'object') {
    return JSON.stringify(value) ?? 'null'
  }

  if (Array.isArray(value)) {
    return `[${value.map(canonicalize).join(',')}]`
  }

  const record = value as Record<string, unknown>

  return `{${Object.keys(record)
    .sort()
    .map(
      (key) =>
        `${JSON.stringify(key)}:${canonicalize(record[key])}`,
    )
    .join(',')}}`
}

async function sha256Hex(
  value: string | ArrayBuffer,
): Promise<string> {
  const data =
    typeof value === 'string'
      ? (new TextEncoder().encode(value).buffer as ArrayBuffer)
      : value

  const digest = await crypto.subtle.digest('SHA-256', data)

  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('')
}

/* -------------------------------------------------------------------------- */
/* Date Utilities                                                             */
/* -------------------------------------------------------------------------- */

function localDateTimeValue() {
  const now = new Date()

  const local = new Date(
    now.getTime() - now.getTimezoneOffset() * 60_000,
  )

  return local.toISOString().slice(0, 16)
}

/* -------------------------------------------------------------------------- */
/* Shared UI Components                                                       */
/* -------------------------------------------------------------------------- */

function InfoRow({
  label,
  value,
}: {
  label: string
  value: string
}) {
  return (
    <div className="rounded-xl border border-stone/60 bg-ivory p-4">
      <p className="text-xs text-olive">{label}</p>

      <p className="mt-2 break-words text-sm font-semibold leading-6 text-ink">
        {value || '—'}
      </p>
    </div>
  )
}

/* -------------------------------------------------------------------------- */
/* Handover Report Page                                                       */
/* -------------------------------------------------------------------------- */

export default function HandoverReportPage() {
  const { carId } = useParams<{ carId: string }>()

  const [searchParams] = useSearchParams()

  const locationState = useLocation()

  const contractState =
    locationState.state as HandoverNavigationState | null

  const { getCar, carsLoading, carsError, bookings } = useRental()
  const guestPending = useGuestRedirect()
  const car = getCar(carId ?? '')

  /* Report States */
  const [report, setReport] = useState<HandoverData | null>(null)

  const [displayedReport, setDisplayedReport] =
    useState<HandoverData | null>(null)

  /* Integrity States */
  const [integrity, setIntegrity] =
    useState<IntegrityState | null>(null)

  const [integrityBusy, setIntegrityBusy] = useState(false)

  const bookingId =
    contractState?.bookingId ??
    bookings.find(
      (booking) =>
        booking.carId === carId &&
        booking.status !== 'CANCELLED' &&
        booking.status !== 'CLOSED',
    )?.id
  const [savedReport, setSavedReport] = useState<InspectionReport | null>(null)
  const [savedReportLoaded, setSavedReportLoaded] = useState(false)
  const [saveError, setSaveError] = useState('')

  useEffect(() => {
    if (!bookingId) {
      setSavedReportLoaded(true)
      return
    }
    let cancelled = false
    fetchInspectionReport(bookingId, 'handover')
      .then((existing) => {
        if (!cancelled) setSavedReport(existing)
      })
      .catch(() => {
        if (!cancelled) setSavedReport(null)
      })
      .finally(() => {
        if (!cancelled) setSavedReportLoaded(true)
      })
    return () => {
      cancelled = true
    }
  }, [bookingId])

  /* Booking Information */
  const from = searchParams.get('from') || ''
  const to = searchParams.get('to') || ''

  const city = searchParams.get('city') || copy.home.cityValue

  const contractNumber =
    contractState?.contractNumber || '—'

  const renterName =
    contractState?.renter?.fullName || '—'

  const contractUrl =
    `/renter/contract/${carId}?${searchParams.toString()}`

  /* Car Validation */
  if (guestPending) return <RentalLoading />
  if (carsLoading) return <RentalLoading />
  if (carsError) return <RentalLoadError />
  if (!car) {
    return (
      <div className="container-page py-10">
        <section className="mx-auto max-w-2xl rounded-[1.5rem] border border-stone bg-linen p-8 text-center">
          <h1 className="display text-3xl text-ink">
            {copy.insurancePage.carNotFound}
          </h1>

          <ButtonLink
            to="/renter/search"
            size="lg"
            className="mt-6"
          >
            {copy.insurancePage.backToSearch}
          </ButtonLink>
        </section>
      </div>
    )
  }

  /* Contract Approval Validation */
  const contractApproved = Boolean(
    bookingId &&
      contractState?.renterApproved &&
      contractState?.renter?.fullName,
  )

  if (!contractApproved) {
    return (
      <div className="container-page py-10">
        <section className="mx-auto max-w-2xl rounded-[1.5rem] border border-stone bg-linen p-7 text-center paper-shadow sm:p-10">
          <AlertTriangle className="mx-auto size-9 text-copper" />

          <h1 className="display mt-5 text-3xl text-ink">
            {copy.handoverReport.missingContract}
          </h1>

          <ButtonLink
            to={contractUrl}
            state={contractState}
            size="lg"
            className="mt-6"
          >
            {copy.handoverReport.backToContractAction}
          </ButtonLink>
        </section>
      </div>
    )
  }

  /* ------------------------------------------------------------------------ */
  /* Submit Handover Form                                                     */
  /* ------------------------------------------------------------------------ */

  const handleSubmit = async (
    event: FormEvent<HTMLFormElement>,
  ) => {
    event.preventDefault()

    const formData = new FormData(event.currentTarget)

    /* Validate the ten required photos */

    const selectedPhotos: {
      slot: (typeof handoverPhotoSlots)[number]
      file: File
    }[] = []

    for (const slot of handoverPhotoSlots) {
      const value = formData.get(`photo_${slot.key}`)

      if (!(value instanceof File) || value.size === 0) {
        window.alert(copy.handoverReport.allPhotosRequired)
        return
      }

      const invalid = validateUploadFile(value, 'image')
      if (invalid) {
        window.alert(
          invalid === 'file_too_large'
            ? copy.common.photoTooLarge
            : copy.common.unsupportedPhoto,
        )
        return
      }

      selectedPhotos.push({
        slot,
        file: value,
      })
    }

    /* Validate Web Crypto */

    if (
      typeof crypto === 'undefined' ||
      !crypto.subtle
    ) {
      window.alert(
        'تعذر إنشاء البصمة الرقمية. تأكدي من تشغيل المشروع عبر localhost أو HTTPS.',
      )
      return
    }

    setIntegrityBusy(true)

    try {
      /* Calculate SHA-256 for each photo */

      const photosWithHashes: HandoverPhoto[] =
        await Promise.all(
          selectedPhotos.map(async ({ slot, file }) => ({
            key: slot.key,
            label: slot.title,
            fileName: file.name,
            sha256: await sha256Hex(
              await file.arrayBuffer(),
            ),
          })),
        )

      /* Build the report */

      const newReport: HandoverData = {
        contractNumber,
        carId: car.id,
        carName: car.name,
        renterName,
        renterType: contractState?.renterType ?? 'local',
        city,
        createdAt: new Date().toISOString(),

        odometer: String(
          formData.get('odometer') ?? '',
        ),

        fuel: String(
          formData.get('fuel') ?? '',
        ),

        dateTime: String(
          formData.get('dateTime') ?? '',
        ),

        location: String(
          formData.get('location') ?? '',
        ),

        damages: String(
          formData.get('damages') ?? '',
        ),

        notes: String(
          formData.get('notes') ?? '',
        ),

        photos: photosWithHashes,
      }

      /* Calculate the overall report hash */

      const reportHash = await sha256Hex(
        canonicalize(newReport),
      )

      /* Save original and displayed reports */

      setReport(newReport)

      setDisplayedReport(newReport)

      setIntegrity({
        originalHash: reportHash,
        currentHash: reportHash,
        isValid: true,
      })

      if (bookingId) {
        const saved = await createInspectionReport({
          bookingId,
          kind: 'handover',
          inspector: renterName,
          mileage: Number(newReport.odometer) || 0,
          energyLevel: Number(newReport.fuel) || 0,
          inspectedAt: newReport.dateTime,
          location: newReport.location,
          damagesText: newReport.damages,
          notes: newReport.notes,
          // The File objects ride along for the storage upload; they stay
          // out of newReport so the integrity hash shape is unchanged.
          photos: photosWithHashes.map((photo, index) => ({
            ...photo,
            file: selectedPhotos[index].file,
          })),
        })
        setSavedReport(saved)
      }
    } catch (error) {
      console.error(
        'Failed to save handover report:',
        error,
      )
      setSaveError(copy.common.saveError)

      window.alert(
        'تعذر إنشاء البصمة الرقمية. تأكدي من تشغيل المشروع عبر localhost أو HTTPS.',
      )
    } finally {
      setIntegrityBusy(false)
    }
  }

  /* ------------------------------------------------------------------------ */
  /* Verify Integrity                                                         */
  /* ------------------------------------------------------------------------ */

  const verifyIntegrity = async () => {
    if (!report || !integrity) return

    const candidate = displayedReport ?? report

    setIntegrityBusy(true)

    try {
      const currentHash = await sha256Hex(
        canonicalize(candidate),
      )

      setIntegrity((previous) =>
        previous
          ? {
              ...previous,
              currentHash,
              isValid:
                currentHash === previous.originalHash,
            }
          : previous,
      )
    } finally {
      setIntegrityBusy(false)
    }
  }

  /* ------------------------------------------------------------------------ */
  /* Simulate Tampering                                                       */
  /* ------------------------------------------------------------------------ */

  const simulateTampering = async () => {
    if (!report || !integrity) return

    const current = displayedReport ?? report

    const modifiedReport: HandoverData = {
      ...current,
      odometer: String(
        Number(current.odometer) + 1000,
      ),
    }

    setIntegrityBusy(true)

    try {
      const modifiedHash = await sha256Hex(
        canonicalize(modifiedReport),
      )

      setDisplayedReport(modifiedReport)

      setIntegrity((previous) =>
        previous
          ? {
              ...previous,
              currentHash: modifiedHash,
              isValid:
                modifiedHash === previous.originalHash,
            }
          : previous,
      )
    } finally {
      setIntegrityBusy(false)
    }
  }

  /* ------------------------------------------------------------------------ */
  /* Restore Original Report                                                 */
  /* ------------------------------------------------------------------------ */

  const restoreOriginal = () => {
    if (!report || !integrity) return

    setDisplayedReport(report)

    setIntegrity({
      originalHash: integrity.originalHash,
      currentHash: integrity.originalHash,
      isValid: true,
    })
  }

  const visibleReport = displayedReport ?? report

  /* Stored photos from the saved report (threaded via savedReport so the
     hashed local report shape — and its integrity check — stays intact). */
  const savedImages = [...(savedReport?.images ?? [])].sort(
    (a, b) => a.position - b.position,
  )

  /* ------------------------------------------------------------------------ */
  /* Fuel Label                                                               */
  /* ------------------------------------------------------------------------ */

  const fuelLabel = (fuel: string) => {
    const labels: Record<string, string> = {
      '0': copy.handoverReport.fuelEmpty,
      '25': copy.handoverReport.fuelQuarter,
      '50': copy.handoverReport.fuelHalf,
      '75': copy.handoverReport.fuelThreeQuarters,
      '100': copy.handoverReport.fuelFull,
    }

    return labels[fuel] || fuel
  }

  /* ======================================================================== */
  /* Page UI                                                                  */
  /* ======================================================================== */

  return (
    <div className="container-page space-y-7 py-7 sm:space-y-9 sm:py-9 lg:py-10">

      {/* ------------------------------------------------------------------ */}
      {/* Heading                                                            */}
      {/* ------------------------------------------------------------------ */}

      <Reveal>
        <div className="flex flex-wrap items-start justify-between gap-4">

          <div>
            <p className="label text-olive">
              {copy.handoverReport.eyebrow}
            </p>

            <h1 className="display mt-3 text-3xl text-ink sm:text-4xl">
              {copy.handoverReport.title}
            </h1>

            <p className="mt-2 max-w-2xl text-sm leading-7 text-olive">
              {copy.handoverReport.description}
            </p>
          </div>

          <Link
            to={contractUrl}
            state={contractState}
            className="inline-flex items-center gap-2 text-sm font-medium text-sage transition-colors hover:text-copper"
          >
            <ArrowLeft
              aria-hidden="true"
              className="size-4"
            />

            {copy.handoverReport.backToContract}
          </Link>

        </div>
      </Reveal>

      {/* ------------------------------------------------------------------ */}
      {/* Booking Information                                                */}
      {/* ------------------------------------------------------------------ */}

      <Reveal delay={0.04}>
        <section className="rounded-2xl border border-stone/80 bg-linen p-5 sm:p-6">

          <div className="flex items-center gap-3">

            <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-sand text-sage">
              <CarFront
                aria-hidden="true"
                className="size-5"
              />
            </span>

            <div>
              <p className="text-xs text-olive">
                {copy.handoverReport.bookingInfo}
              </p>

              <h2 className="mt-1 text-base font-semibold text-ink">
                {car.name}
              </h2>
            </div>

          </div>

          <div className="mt-5 grid gap-3 sm:grid-cols-2">

            <InfoRow
              label={copy.handoverReport.contractNumber}
              value={contractNumber}
            />

            <InfoRow
              label={copy.handoverReport.renterName}
              value={renterName}
            />

            <InfoRow
              label={copy.handoverReport.office}
              value={car.office}
            />

            <InfoRow
              label={copy.home.city}
              value={city}
            />

          </div>

          {from && to && (
            <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-olive">

              <Clock3
                aria-hidden="true"
                className="size-4"
              />

              <span>
                {fmtDate(`${from}T12:00:00`)} –{' '}
                {fmtDate(`${to}T12:00:00`)}
              </span>

            </div>
          )}

        </section>
      </Reveal>

      {/* ================================================================== */}
      {/* Handover Form                                                      */}
      {/* ================================================================== */}

      <Reveal delay={0.08}>
        {savedReportLoaded && (
          <p role="status" className="rounded-xl border border-stone/70 bg-linen px-4 py-3 text-sm text-olive">
            {savedReport
              ? `${copy.common.inspectionSaved} ${new Date(savedReport.inspectedAt).toLocaleString('ar-SY')} · ${savedReport.mileage} ${copy.handoverReport.odometerUnit}`
              : copy.common.noInspectionYet}
          </p>
        )}
        {saveError && (
          <p role="alert" className="text-sm text-clay">{saveError}</p>
        )}

        <form
          onSubmit={handleSubmit}
          className="space-y-6"
        >

          {/* -------------------------------------------------------------- */}
          {/* Vehicle Photo Checklist                                        */}
          {/* -------------------------------------------------------------- */}

          <section className="rounded-[1.5rem] border border-stone/80 bg-linen p-5 paper-shadow sm:p-7">

            <div className="flex items-center gap-3">

              <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-sand text-sage">
                <Camera
                  aria-hidden="true"
                  className="size-5"
                />
              </span>

              <div>
                <p className="label text-olive">
                  {copy.handoverReport.photosTitle}
                </p>

                <h2 className="display mt-1 text-2xl text-ink">
                  {copy.handoverReport.photoChecklistTitle}
                </h2>
              </div>

            </div>

            <p className="mt-4 text-sm leading-7 text-olive">
              {copy.handoverReport.photoChecklistDescription}
            </p>

            {/* Ten Required Photo Uploads */}

            <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">

              {handoverPhotoSlots.map((slot, index) => (
                <div
                  key={slot.key}
                  className="rounded-2xl border border-stone/70 bg-ivory p-4 transition-colors hover:border-sage/60"
                >

                  {/* Photo Slot Heading */}

                  <div className="flex items-start gap-3">

                    <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-sand text-sm font-semibold text-forest">
                      {String(index + 1).padStart(2, '0')}
                    </span>

                    <div className="min-w-0 flex-1">

                      <h3 className="text-sm font-semibold text-ink">
                        {slot.title}
                      </h3>

                      <p className="mt-2 text-xs leading-6 text-olive">
                        {slot.hint}
                      </p>

                    </div>

                  </div>

                  {/* Photo Upload Input */}

                  <label className="mt-4 block text-xs font-medium text-ink">

                    {copy.handoverReport.photoUploadLabel}

                    <input
                      type="file"
                      name={`photo_${slot.key}`}
                      accept="image/jpeg,image/png,image/webp"
                      capture="environment"
                      required
                      onChange={(event) => {
                        const file = event.currentTarget.files?.[0]
                        if (!file) return
                        const invalid = validateUploadFile(file, 'image')
                        if (invalid) {
                          window.alert(
                            invalid === 'file_too_large'
                              ? copy.common.photoTooLarge
                              : copy.common.unsupportedPhoto,
                          )
                          event.currentTarget.value = ''
                        }
                      }}
                      className="mt-2 block w-full rounded-xl border border-stone bg-white p-3 text-xs text-olive file:me-2 file:rounded-lg file:border-0 file:bg-sand file:px-3 file:py-2 file:text-xs file:font-medium file:text-forest"
                    />

                  </label>

                </div>
              ))}

            </div>

            {/* Photos Notice */}

            <div className="mt-5 flex items-start gap-3 rounded-xl border border-copper/20 bg-copper/5 p-4">

              <AlertTriangle
                aria-hidden="true"
                className="mt-0.5 size-5 shrink-0 text-copper"
              />

              <p className="text-xs leading-6 text-ink/75">
                {copy.handoverReport.photosHint}
              </p>

            </div>

          </section>

          {/* -------------------------------------------------------------- */}
          {/* Odometer and Fuel                                               */}
          {/* -------------------------------------------------------------- */}

          <section className="rounded-[1.5rem] border border-stone/80 bg-linen p-5 paper-shadow sm:p-7">

            <div className="flex items-center gap-3">

              <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-sand text-sage">
                <Gauge
                  aria-hidden="true"
                  className="size-5"
                />
              </span>

              <div>
                <p className="label text-olive">
                  {copy.handoverReport.odometerTitle}
                </p>

                <h2 className="display mt-1 text-2xl text-ink">
                  {copy.handoverReport.odometerTitle}
                </h2>
              </div>

            </div>

            <div className="mt-6 grid gap-5 sm:grid-cols-2">

              {/* Odometer */}

              <label className="block text-sm font-medium text-ink">

                {copy.handoverReport.odometerLabel}

                <div className="mt-2 flex h-12 items-center rounded-xl border border-stone bg-ivory px-4 focus-within:border-sage focus-within:ring-2 focus-within:ring-sage/10">

                  <input
                    type="number"
                    name="odometer"
                    min="0"
                    step="1"
                    required
                    placeholder="مثلاً 45200"
                    className="h-full min-w-0 flex-1 bg-transparent text-sm text-ink outline-none"
                  />

                  <span className="text-xs text-olive">
                    {copy.handoverReport.odometerUnit}
                  </span>

                </div>

              </label>

              {/* Fuel */}

              <label className="block text-sm font-medium text-ink">

                {copy.handoverReport.fuelLabel}

                <div className="relative mt-2">

                  <select
                    name="fuel"
                    required
                    defaultValue=""
                    className="h-12 w-full appearance-none rounded-xl border border-stone bg-ivory px-4 text-sm text-ink outline-none focus:border-sage focus:ring-2 focus:ring-sage/10"
                  >

                    <option value="" disabled>
                      {copy.handoverReport.selectFuel}
                    </option>

                    <option value="0">
                      {copy.handoverReport.fuelEmpty}
                    </option>

                    <option value="25">
                      {copy.handoverReport.fuelQuarter}
                    </option>

                    <option value="50">
                      {copy.handoverReport.fuelHalf}
                    </option>

                    <option value="75">
                      {copy.handoverReport.fuelThreeQuarters}
                    </option>

                    <option value="100">
                      {copy.handoverReport.fuelFull}
                    </option>

                  </select>

                  <Fuel
                    aria-hidden="true"
                    className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-olive"
                  />

                </div>

              </label>

            </div>

          </section>

          {/* -------------------------------------------------------------- */}
          {/* Date and Location                                               */}
          {/* -------------------------------------------------------------- */}

          <section className="rounded-[1.5rem] border border-stone/80 bg-linen p-5 paper-shadow sm:p-7">

            <div className="flex items-center gap-3">

              <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-sand text-sage">
                <MapPin
                  aria-hidden="true"
                  className="size-5"
                />
              </span>

              <div>
                <p className="label text-olive">
                  {copy.handoverReport.dateTimeTitle}
                </p>

                <h2 className="display mt-1 text-2xl text-ink">
                  {copy.handoverReport.dateTimeTitle}
                </h2>
              </div>

            </div>

            <div className="mt-6 grid gap-5 sm:grid-cols-2">

              {/* Date and Time */}

              <label className="block text-sm font-medium text-ink">

                {copy.handoverReport.dateTimeLabel}

                <input
                  type="datetime-local"
                  name="dateTime"
                  required
                  defaultValue={localDateTimeValue()}
                  className="mt-2 h-12 w-full rounded-xl border border-stone bg-ivory px-4 text-sm text-ink outline-none focus:border-sage focus:ring-2 focus:ring-sage/10"
                />

              </label>

              {/* Location */}

              <label className="block text-sm font-medium text-ink">

                {copy.handoverReport.locationLabel}

                <input
                  type="text"
                  name="location"
                  required
                  placeholder={copy.handoverReport.locationPlaceholder}
                  className="mt-2 h-12 w-full rounded-xl border border-stone bg-ivory px-4 text-sm text-ink outline-none placeholder:text-olive/60 focus:border-sage focus:ring-2 focus:ring-sage/10"
                />

                <span className="mt-2 block text-xs font-normal text-olive">
                  {copy.handoverReport.locationHint}
                </span>

              </label>

            </div>

          </section>

          {/* -------------------------------------------------------------- */}
          {/* Existing Damages and Notes                                      */}
          {/* -------------------------------------------------------------- */}

          <section className="rounded-[1.5rem] border border-stone/80 bg-linen p-5 paper-shadow sm:p-7">

            <div className="flex items-center gap-3">

              <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-copper/10 text-copper">
                <AlertTriangle
                  aria-hidden="true"
                  className="size-5"
                />
              </span>

              <div>
                <p className="label text-olive">
                  {copy.handoverReport.damagesTitle}
                </p>

                <h2 className="display mt-1 text-2xl text-ink">
                  {copy.handoverReport.damagesTitle}
                </h2>
              </div>

            </div>

            <p className="mt-3 text-sm leading-7 text-olive">
              {copy.handoverReport.damagesDescription}
            </p>

            {/* Damages */}

            <label className="mt-5 block text-sm font-medium text-ink">

              {copy.handoverReport.damagesLabel}

              <textarea
                name="damages"
                rows={4}
                placeholder={copy.handoverReport.damagesPlaceholder}
                className="mt-2 w-full resize-y rounded-xl border border-stone bg-ivory p-4 text-sm leading-7 text-ink outline-none placeholder:text-olive/60 focus:border-sage focus:ring-2 focus:ring-sage/10"
              />

            </label>

            {/* Notes */}

            <label className="mt-5 block text-sm font-medium text-ink">

              {copy.handoverReport.notesLabel}

              <textarea
                name="notes"
                rows={3}
                placeholder={copy.handoverReport.notesPlaceholder}
                className="mt-2 w-full resize-y rounded-xl border border-stone bg-ivory p-4 text-sm leading-7 text-ink outline-none placeholder:text-olive/60 focus:border-sage focus:ring-2 focus:ring-sage/10"
              />

            </label>

          </section>

          {/* -------------------------------------------------------------- */}
          {/* Important Notice                                                */}
          {/* -------------------------------------------------------------- */}

          <section className="flex items-start gap-3 rounded-xl border border-copper/20 bg-copper/5 p-4">

            <AlertTriangle
              aria-hidden="true"
              className="mt-0.5 size-5 shrink-0 text-copper"
            />

            <p className="text-xs leading-6 text-ink/75">
              {copy.handoverReport.approvalNote}
            </p>

          </section>

          <section className="rounded-xl bg-sand/60 p-4">
            <p className="text-xs leading-6 text-olive">
              {copy.handoverReport.demoNotice}
            </p>
          </section>

          {/* Submit Button */}

          <Button
            type="submit"
            size="lg"
            disabled={integrityBusy}
            className="w-full justify-center"
          >
            {copy.handoverReport.submit}

            <ArrowLeft
              aria-hidden="true"
              className="size-4"
            />
          </Button>

        </form>
      </Reveal>

      {/* ================================================================== */}
      {/* Handover Report Preview                                            */}
      {/* ================================================================== */}

      {report && visibleReport && integrity && (
        <Reveal>

          <section className="rounded-[1.5rem] border border-sage/30 bg-linen p-5 paper-shadow sm:p-7">

            {/* Report Heading */}

            <div className="flex items-center gap-3">

              <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-sage/10 text-sage">
                <CheckCircle2
                  aria-hidden="true"
                  className="size-6"
                />
              </span>

              <div>
                <p className="label text-sage">
                  {copy.handoverReport.reportCreated}
                </p>

                <h2 className="display mt-1 text-2xl text-ink">
                  {copy.handoverReport.reportSummary}
                </h2>
              </div>

            </div>

            {/* Report Information */}

            <div className="mt-5 grid gap-3 sm:grid-cols-2">

              <InfoRow
                label={copy.handoverReport.odometer}
                value={`${visibleReport.odometer} ${copy.handoverReport.odometerUnit}`}
              />

              <InfoRow
                label={copy.handoverReport.fuel}
                value={fuelLabel(visibleReport.fuel)}
              />

              <InfoRow
                label={copy.handoverReport.dateTime}
                value={new Date(
                  visibleReport.dateTime,
                ).toLocaleString('ar-SY')}
              />

              <InfoRow
                label={copy.handoverReport.location}
                value={visibleReport.location}
              />

              <InfoRow
                label={copy.handoverReport.photoCount}
                value={`${visibleReport.photos.length} ${copy.handoverReport.photos}`}
              />

            </div>

            {/* Existing Damages */}

            <div className="mt-5 rounded-xl bg-ivory p-4">

              <h3 className="text-sm font-semibold text-ink">
                {copy.handoverReport.existingDamages}
              </h3>

              <p className="mt-2 whitespace-pre-wrap text-sm leading-7 text-olive">
                {visibleReport.damages ||
                  copy.handoverReport.noDamages}
              </p>

            </div>

            {/* Additional Notes */}

            <div className="mt-4 rounded-xl bg-ivory p-4">

              <h3 className="text-sm font-semibold text-ink">
                {copy.handoverReport.notes}
              </h3>

              <p className="mt-2 whitespace-pre-wrap text-sm leading-7 text-olive">
                {visibleReport.notes ||
                  copy.handoverReport.noNotes}
              </p>

            </div>

            {/* ---------------------------------------------------------- */}
            {/* Digital Integrity Verification                             */}
            {/* ---------------------------------------------------------- */}

            <section className="mt-6 rounded-[1.5rem] border border-stone/80 bg-ivory p-5 sm:p-6">

              <div className="flex flex-wrap items-center justify-between gap-3">

                <div className="flex items-center gap-3">

                  <span className="flex size-11 items-center justify-center rounded-xl bg-sand text-sage">
                    <ShieldCheck
                      aria-hidden="true"
                      className="size-6"
                    />
                  </span>

                  <div>
                    <p className="label text-olive">
                      SHA-256
                    </p>

                    <h3 className="display mt-1 text-xl text-ink">
                      {copy.handoverReport.integrityTitle}
                    </h3>
                  </div>

                </div>

                <span
                  className={`rounded-full px-3 py-2 text-xs font-semibold ${
                    integrity.isValid
                      ? 'bg-sage/10 text-sage'
                      : 'bg-copper/10 text-copper'
                  }`}
                >
                  {integrity.isValid
                    ? copy.handoverReport.integrityValid
                    : copy.handoverReport.integrityTampered}
                </span>

              </div>

              <p className="mt-4 text-sm leading-7 text-olive">
                {copy.handoverReport.integrityDescription}
              </p>

              {/* Hash Information */}

              <div className="mt-5 grid gap-3 sm:grid-cols-2">

                <InfoRow
                  label={copy.handoverReport.hashAlgorithm}
                  value="SHA-256"
                />

                <InfoRow
                  label={copy.handoverReport.hashCreatedAt}
                  value={new Date(
                    report.createdAt,
                  ).toLocaleString('ar-SY')}
                />

              </div>

              {/* Original Hash */}

              <div className="mt-4 space-y-3">

                <div className="rounded-xl border border-stone/60 bg-linen p-4">

                  <p className="text-xs text-olive">
                    {copy.handoverReport.originalHash}
                  </p>

                  <code className="mt-2 block break-all text-xs leading-6 text-ink">
                    {integrity.originalHash}
                  </code>

                </div>

                {/* Current Hash */}

                <div className="rounded-xl border border-stone/60 bg-linen p-4">

                  <p className="text-xs text-olive">
                    {copy.handoverReport.currentHash}
                  </p>

                  <code className="mt-2 block break-all text-xs leading-6 text-ink">
                    {integrity.currentHash}
                  </code>

                </div>

              </div>

              {/* Individual Photo Hashes */}

              <div className="mt-5">

                <h4 className="text-sm font-semibold text-ink">
                  {copy.handoverReport.photoHashesTitle}
                </h4>

                <div className="mt-3 space-y-3">

                  {visibleReport.photos.map((photo, index) => (
                    <div
                      key={photo.key}
                      className="rounded-xl bg-linen p-4"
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

                      <p className="text-sm font-semibold text-ink">
                        {photo.label}
                      </p>

                      <p className="mt-2 text-xs text-olive">
                        {photo.fileName}
                      </p>

                      <code className="mt-3 block break-all text-[0.68rem] leading-5 text-olive">
                        SHA-256: {photo.sha256}
                      </code>

                    </div>
                  ))}

                </div>

              </div>

              {/* Integrity Actions */}

              <div className="mt-5 flex flex-wrap gap-3">

                <Button
                  type="button"
                  size="lg"
                  disabled={integrityBusy}
                  onClick={verifyIntegrity}
                >
                  {copy.handoverReport.verifyIntegrity}
                </Button>

                <Button
                  type="button"
                  variant="outline"
                  size="lg"
                  disabled={integrityBusy}
                  onClick={simulateTampering}
                >
                  {copy.handoverReport.simulateTampering}
                </Button>

                {!integrity.isValid && (
                  <Button
                    type="button"
                    variant="light"
                    size="lg"
                    disabled={integrityBusy}
                    onClick={restoreOriginal}
                  >
                    {copy.handoverReport.restoreOriginal}
                  </Button>
                )}

              </div>

              {/* Integrity note */}

              <div className="mt-5 rounded-xl bg-sand/60 p-4">
                <p className="text-xs leading-6 text-olive">
                  {copy.handoverReport.integrityDemoNote}
                </p>
              </div>

            </section>

            {/* Report Footer */}

            <p className="mt-5 text-xs leading-6 text-olive">
              {copy.handoverReport.reportCreatedBody}
            </p>

            {/* Go to Return Report */}

            <div className="mt-6 flex justify-start">

              <ButtonLink
                to={`/renter/return/${car.id}${
                  searchParams.toString()
                    ? `?${searchParams.toString()}`
                    : ''
                }`}
                state={{
                  ...(contractState ?? {}),
                  bookingId,
                  handoverReport: report,
                }}
                size="lg"
                className="w-full justify-center sm:w-auto"
              >
                {copy.returnReport.goToReturn}

                <ArrowLeft
                  aria-hidden="true"
                  className="size-4"
                />

              </ButtonLink>

            </div>

          </section>

        </Reveal>
      )}

    </div>
  )
}
