import { Link } from 'react-router-dom'
import { ArrowRight, Eye, EyeOff, Pencil, RefreshCw, Tag } from 'lucide-react'
import type { ReactNode } from 'react'
import { SmartImage } from '@/components/ui/SmartImage'
import { HiddenBadge, VehicleStatusBadge } from '@/features/office/components/StatusBadges'
import { Skeleton } from '@/features/office/components/OfficeSkeleton'
import { useOfficeCopy } from '@/features/office/i18n/useOfficeCopy'
import { formatCurrency, formatNumber, pick } from '@/features/office/lib/format'
import { vehicleImageAsset } from '@/features/office/lib/vehicleImage'
import type { Branch, OfficeVehicle } from '@/features/office/types/office.types'
import { useI18n } from '@/i18n/context'
import { cn } from '@/lib/cn'

type CarCardProps = {
  vehicle: OfficeVehicle
  branch: Branch | undefined
  busy: boolean
  onEdit: (vehicle: OfficeVehicle) => void
  onStatus: (vehicle: OfficeVehicle) => void
  onPrice: (vehicle: OfficeVehicle) => void
  onToggleHidden: (vehicle: OfficeVehicle) => void
}

const actionClass =
  'inline-flex min-h-11 items-center gap-2 text-[12px] font-medium text-ink/60 transition-colors hover:text-ink disabled:pointer-events-none disabled:opacity-40'

function ActionButton({
  icon,
  children,
  onClick,
  disabled,
}: {
  icon: ReactNode
  children: ReactNode
  onClick: () => void
  disabled?: boolean
}) {
  return (
    <button type="button" onClick={onClick} disabled={disabled} className={actionClass}>
      {icon}
      {children}
    </button>
  )
}

export function CarCard({
  vehicle,
  branch,
  busy,
  onEdit,
  onStatus,
  onPrice,
  onToggleHidden,
}: CarCardProps) {
  const t = useOfficeCopy()
  const { lang } = useI18n()
  const detailsPath = `/office/cars/${vehicle.id}`
  const name = `${vehicle.make} ${vehicle.model}`

  return (
    <li className="flex flex-col border border-ink/10 bg-linen/40">
      <Link to={detailsPath} tabIndex={-1} aria-hidden="true" className="block">
        <div className="aspect-[4/3] overflow-hidden bg-stone/50">
          <SmartImage
            asset={vehicleImageAsset(vehicle, lang)}
            sizes="(min-width: 1024px) 30vw, (min-width: 640px) 45vw, 100vw"
            className={cn('transition-opacity duration-500', vehicle.hidden && 'opacity-55')}
          />
        </div>
      </Link>

      <div className="flex flex-1 flex-col p-5">
        <div className="flex flex-wrap items-center gap-2">
          <VehicleStatusBadge status={vehicle.status} />
          {vehicle.hidden && <HiddenBadge />}
        </div>

        <h2 className="mt-4 font-display text-[1.75rem] leading-none text-ink">
          <Link to={detailsPath} className="underline-offset-4 hover:underline">
            <span dir="ltr">{name}</span>
          </Link>
        </h2>
        <p className="mt-2 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] text-ink/45">
          <span>{formatNumber(vehicle.year, lang)}</span>
          <span aria-hidden="true">·</span>
          <span dir="ltr">{vehicle.plate}</span>
          <span aria-hidden="true">·</span>
          <span>{pick(vehicle.colour, lang)}</span>
        </p>

        <dl className="mt-5 grid grid-cols-2 gap-4 border-t border-ink/10 pt-4">
          <div className="min-w-0">
            <dt className="label text-ink/35">{t.cars.card.branch}</dt>
            <dd className="mt-1.5 truncate text-[12.5px] leading-snug text-ink/75">
              {branch ? pick(branch.name, lang) : t.cars.card.noBranch}
            </dd>
          </div>
          <div>
            <dt className="label text-ink/35">{t.cars.card.dailyRate}</dt>
            <dd className="mt-1.5 text-[12.5px] leading-snug text-ink/75">
              <span dir="ltr">{formatCurrency(vehicle.dailyRate, lang)}</span>
            </dd>
          </div>
        </dl>

        <div className="mt-auto border-t border-ink/10 pt-3">
          <Link
            to={detailsPath}
            aria-label={`${t.cars.actions.details} — ${name}`}
            className="group inline-flex min-h-11 items-center gap-1.5 text-[12px] font-medium text-ink transition-colors hover:text-copper"
          >
            {t.cars.actions.details}
            <ArrowRight
              className="size-3.5 transition-transform duration-300 group-hover:translate-x-1 rtl:rotate-180 rtl:group-hover:-translate-x-1"
              aria-hidden="true"
            />
          </Link>
          <div className="flex flex-wrap gap-x-5">
            <ActionButton
              icon={<Pencil className="size-3.5 text-ink/40" aria-hidden="true" />}
              onClick={() => onEdit(vehicle)}
            >
              {t.cars.actions.edit}
            </ActionButton>
            <ActionButton
              icon={<RefreshCw className="size-3.5 text-ink/40" aria-hidden="true" />}
              onClick={() => onStatus(vehicle)}
            >
              {t.cars.actions.changeStatus}
            </ActionButton>
            <ActionButton
              icon={<Tag className="size-3.5 text-ink/40" aria-hidden="true" />}
              onClick={() => onPrice(vehicle)}
            >
              {t.cars.actions.changePrice}
            </ActionButton>
            <ActionButton
              icon={
                vehicle.hidden ? (
                  <Eye className="size-3.5 text-ink/40" aria-hidden="true" />
                ) : (
                  <EyeOff className="size-3.5 text-ink/40" aria-hidden="true" />
                )
              }
              onClick={() => onToggleHidden(vehicle)}
              disabled={busy}
            >
              {vehicle.hidden ? t.cars.actions.unhide : t.cars.actions.hide}
            </ActionButton>
          </div>
        </div>
      </div>
    </li>
  )
}

export function CarCardSkeleton() {
  return (
    <li aria-hidden="true" className="border border-ink/10 bg-linen/40">
      <Skeleton className="aspect-[4/3] w-full" />
      <div className="space-y-4 p-5">
        <Skeleton className="h-5 w-24 rounded-full" />
        <Skeleton className="h-7 w-40" />
        <Skeleton className="h-3 w-48" />
        <div className="grid grid-cols-2 gap-4 border-t border-ink/10 pt-4">
          <Skeleton className="h-8 w-full" />
          <Skeleton className="h-8 w-full" />
        </div>
        <Skeleton className="h-3.5 w-full" />
      </div>
    </li>
  )
}
