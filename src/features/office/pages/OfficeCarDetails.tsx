import { useMemo, useState, type ReactNode } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, Eye, EyeOff, Pencil, RefreshCw, Tag } from 'lucide-react'
import { Button, ButtonLink } from '@/components/ui/Button'
import { SectionLabel } from '@/components/ui/SectionLabel'
import { SmartImage } from '@/components/ui/SmartImage'
import { OfficeError } from '@/features/office/components/OfficeNotice'
import { Skeleton } from '@/features/office/components/OfficeSkeleton'
import { HiddenBadge, VehicleStatusBadge } from '@/features/office/components/StatusBadges'
import { VehicleBookingsList } from '@/features/office/components/VehicleBookingsList'
import { VehicleFormModal } from '@/features/office/components/VehicleFormModal'
import {
  VehiclePriceModal,
  VehicleStatusModal,
} from '@/features/office/components/VehicleQuickModals'
import { useOffice } from '@/features/office/context/office-context'
import { useOfficeCopy } from '@/features/office/i18n/useOfficeCopy'
import { formatCurrency, formatMileage, formatNumber, pick } from '@/features/office/lib/format'
import { vehicleBookingGroups } from '@/features/office/lib/selectors'
import { useVehicleHidden } from '@/features/office/lib/useVehicleHidden'
import { vehicleImageAsset } from '@/features/office/lib/vehicleImage'
import { useI18n } from '@/i18n/context'
import { cn } from '@/lib/cn'
import { useDocumentTitle } from '@/lib/useDocumentTitle'

type Dialog = 'form' | 'status' | 'price' | null

function SectionBlock({
  label,
  title,
  intro,
  children,
}: {
  label: string
  title: string
  intro?: string
  children: ReactNode
}) {
  return (
    <section>
      <div className="border-t border-ink/10 pt-5">
        <p className="label text-copper">{label}</p>
        <h2 className="mt-3 font-display text-[2rem] leading-none text-ink">{title}</h2>
        {intro && (
          <p className="mt-3 max-w-2xl text-[12.5px] leading-relaxed text-ink/50">{intro}</p>
        )}
      </div>
      <div className="mt-6">{children}</div>
    </section>
  )
}

function Fact({ label, value, ltr }: { label: string; value: ReactNode; ltr?: boolean }) {
  return (
    <div className="min-w-0">
      <dt className="label text-ink/35">{label}</dt>
      <dd
        className={cn('mt-1.5 text-[13px] leading-snug text-ink/75', ltr && 'rtl:text-end')}
        {...(ltr ? { dir: 'ltr' } : {})}
      >
        {value}
      </dd>
    </div>
  )
}

function DetailsSkeleton() {
  return (
    <div aria-busy="true" className="mt-8 space-y-10">
      <div className="space-y-4">
        <Skeleton className="h-3 w-40" />
        <Skeleton className="h-12 w-full max-w-md" />
        <Skeleton className="h-3 w-56" />
      </div>
      <div className="grid gap-8 lg:grid-cols-12">
        <Skeleton className="aspect-[4/3] w-full sm:aspect-[16/10] lg:col-span-7" />
        <div className="grid grid-cols-2 content-start gap-x-6 gap-y-6 lg:col-span-5">
          {Array.from({ length: 10 }).map((_, index) => (
            <div key={index} className="space-y-2">
              <Skeleton className="h-2.5 w-16" />
              <Skeleton className="h-4 w-24" />
            </div>
          ))}
        </div>
      </div>
      <div className="border-t border-ink/10">
        {Array.from({ length: 3 }).map((_, index) => (
          <div key={index} className="flex items-center justify-between gap-6 border-b border-ink/10 py-5">
            <Skeleton className="h-3.5 w-32" />
            <Skeleton className="h-3.5 w-24" />
          </div>
        ))}
      </div>
    </div>
  )
}

export default function OfficeCarDetails() {
  const { carId = '' } = useParams()
  const t = useOfficeCopy()
  const { lang } = useI18n()
  const { vehicles, branches, bookings, loading, error, reload } = useOffice()
  const { toggle, busyId } = useVehicleHidden()
  const [dialog, setDialog] = useState<Dialog>(null)
  const [session, setSession] = useState(0)
  const [now] = useState(() => new Date())

  const vehicle = vehicles.find((item) => item.id === carId)
  const branch = vehicle ? branches.find((item) => item.id === vehicle.branchId) : undefined
  const groups = useMemo(() => vehicleBookingGroups(bookings, carId, now), [bookings, carId, now])

  useDocumentTitle(
    vehicle ? `${vehicle.make} ${vehicle.model} — ${t.meta.carDetails}` : t.carDetails.notFound.title,
  )

  const openDialog = (next: Exclude<Dialog, null>) => {
    setSession((current) => current + 1)
    setDialog(next)
  }
  const closeDialog = () => setDialog(null)

  const backLink = (
    <Link
      to="/office/cars"
      className="group inline-flex min-h-11 items-center gap-2 text-[11px] font-medium uppercase tracking-[0.12em] text-ink/45 transition-colors hover:text-ink rtl:tracking-[0.02em]"
    >
      <ArrowLeft
        className="size-3.5 transition-transform duration-300 group-hover:-translate-x-1 rtl:rotate-180 rtl:group-hover:translate-x-1"
        aria-hidden="true"
      />
      {t.carDetails.back}
    </Link>
  )

  if (loading) {
    return (
      <div>
        {backLink}
        <span className="sr-only">{t.common.loading}</span>
        <DetailsSkeleton />
      </div>
    )
  }

  if (error) {
    return (
      <div>
        {backLink}
        <div className="mt-8">
          <OfficeError
            title={t.carDetails.error.title}
            body={t.carDetails.error.body}
            retryLabel={t.common.retry}
            onRetry={() => void reload()}
          />
        </div>
      </div>
    )
  }

  if (!vehicle) {
    return (
      <div>
        {backLink}
        <div className="mt-8 border border-ink/10 bg-linen/40 px-6 py-12">
          <p className="label text-copper">{t.carDetails.label}</p>
          <h1 className="mt-4 max-w-lg font-display text-[2.4rem] leading-[1.05] text-ink">
            {t.carDetails.notFound.title}
          </h1>
          <p className="mt-3 max-w-md text-[12.5px] leading-relaxed text-ink/50">
            {t.carDetails.notFound.body}
          </p>
          <ButtonLink to="/office/cars" variant="outline" className="mt-6">
            {t.carDetails.back}
          </ButtonLink>
        </div>
      </div>
    )
  }

  const specs = t.carDetails.specs
  const notProvided = t.carDetails.notProvided
  const name = `${vehicle.make} ${vehicle.model}`

  return (
    <div>
      {backLink}

      <header className="mt-4 border-b border-ink/10 pb-8">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="min-w-0">
            <SectionLabel index="02" label={t.carDetails.label} />
            <h1 className="display mt-4 max-w-2xl text-[clamp(2.4rem,5vw,4rem)] leading-[0.95] tracking-[-0.02em] text-ink">
              <span dir="ltr">{name}</span>
            </h1>
            <p className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] text-ink/45">
              <span>{vehicle.year}</span>
              <span aria-hidden="true">·</span>
              <span dir="ltr" className="tracking-[0.06em]">
                {vehicle.plate}
              </span>
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-2">
              <VehicleStatusBadge status={vehicle.status} />
              {vehicle.hidden && <HiddenBadge />}
            </div>
          </div>

          <div role="group" aria-label={t.carDetails.actions} className="flex flex-wrap gap-3">
            <Button variant="outline" onClick={() => openDialog('form')}>
              <Pencil className="size-3.5" aria-hidden="true" />
              {t.cars.actions.edit}
            </Button>
            <Button variant="outline" onClick={() => openDialog('status')}>
              <RefreshCw className="size-3.5" aria-hidden="true" />
              {t.cars.actions.changeStatus}
            </Button>
            <Button variant="outline" onClick={() => openDialog('price')}>
              <Tag className="size-3.5" aria-hidden="true" />
              {t.cars.actions.changePrice}
            </Button>
            <Button
              variant="outline"
              onClick={() => void toggle(vehicle)}
              disabled={busyId === vehicle.id}
            >
              {vehicle.hidden ? (
                <Eye className="size-3.5" aria-hidden="true" />
              ) : (
                <EyeOff className="size-3.5" aria-hidden="true" />
              )}
              {vehicle.hidden ? t.cars.actions.unhide : t.cars.actions.hide}
            </Button>
          </div>
        </div>
      </header>

      <div className="mt-10 space-y-14">
        <div className="grid gap-8 lg:grid-cols-12 lg:gap-10">
          <div className="aspect-[4/3] overflow-hidden bg-stone/50 sm:aspect-[16/10] lg:col-span-7">
            <SmartImage
              asset={vehicleImageAsset(vehicle, lang)}
              priority
              sizes="(min-width: 1024px) 55vw, 100vw"
              className={vehicle.hidden ? 'opacity-55' : undefined}
            />
          </div>

          <section aria-labelledby="car-specs" className="lg:col-span-5">
            <p className="label text-copper">{specs.label}</p>
            <h2 id="car-specs" className="mt-3 font-display text-[2rem] leading-none text-ink">
              {specs.title}
            </h2>
            <dl className="mt-6 grid grid-cols-2 gap-x-6 gap-y-6 border-t border-ink/10 pt-6">
              <Fact label={specs.make} value={vehicle.make} ltr />
              <Fact label={specs.model} value={vehicle.model} ltr />
              <Fact label={specs.year} value={vehicle.year} />
              <Fact label={specs.branch} value={branch ? pick(branch.name, lang) : t.cars.card.noBranch} />
              <Fact label={specs.dailyRate} value={formatCurrency(vehicle.dailyRate, lang)} ltr />
              <Fact label={specs.status} value={<VehicleStatusBadge status={vehicle.status} />} />
              <Fact label={specs.seats} value={formatNumber(vehicle.seats, lang)} />
              <Fact label={specs.transmission} value={t.cars.transmission[vehicle.transmission]} />
              <Fact label={specs.energy} value={t.cars.energy[vehicle.energy]} />
              <Fact
                label={specs.range}
                value={vehicle.rangeKm ? formatMileage(vehicle.rangeKm, lang) : notProvided}
              />
              <Fact label={specs.colour} value={pick(vehicle.colour, lang)} />
            </dl>
          </section>
        </div>

        <div className="grid gap-14 lg:grid-cols-12 lg:gap-10">
          <div className="lg:col-span-5">
            <SectionBlock label={t.carDetails.features.label} title={t.carDetails.features.title}>
              {vehicle.features.length === 0 ? (
                <p className="text-[12.5px] text-ink/45">{t.carDetails.features.empty}</p>
              ) : (
                <ul className="border-t border-ink/10">
                  {vehicle.features.map((feature, index) => (
                    <li
                      key={index}
                      className="flex items-center gap-3 border-b border-ink/10 py-3 text-[13px] text-ink/75"
                    >
                      <span aria-hidden="true" className="size-1 shrink-0 rounded-full bg-copper" />
                      {pick(feature, lang)}
                    </li>
                  ))}
                </ul>
              )}
            </SectionBlock>
          </div>

          <div className="lg:col-span-7">
            <SectionBlock
              label={t.carDetails.description.label}
              title={t.carDetails.description.title}
            >
              <p className="max-w-xl text-sm leading-relaxed text-ink/60">
                {pick(vehicle.description, lang) || t.carDetails.description.empty}
              </p>
            </SectionBlock>
          </div>
        </div>

        <SectionBlock
          label={t.carDetails.bookings.label}
          title={t.carDetails.bookings.title}
          intro={t.carDetails.bookings.intro}
        >
          <VehicleBookingsList groups={groups} />
        </SectionBlock>
      </div>

      <VehicleFormModal
        open={dialog === 'form'}
        vehicle={vehicle}
        session={session}
        onClose={closeDialog}
      />
      <VehicleStatusModal
        open={dialog === 'status'}
        vehicle={vehicle}
        session={session}
        onClose={closeDialog}
      />
      <VehiclePriceModal
        open={dialog === 'price'}
        vehicle={vehicle}
        session={session}
        onClose={closeDialog}
      />
    </div>
  )
}
