import type { VehicleQuery } from '@/features/office/lib/selectors'
import type { OfficeVehicle, VehicleStatus } from '@/features/office/types/office.types'

export const EMPTY_VEHICLE_QUERY: VehicleQuery = {
  search: '',
  status: 'all',
  branchId: 'all',
  visibility: 'all',
}

const STATUSES: VehicleStatus[] = ['available', 'rented', 'maintenance']

function readStatus(value: string | null): VehicleQuery['status'] {
  return STATUSES.find((item) => item === value) ?? 'all'
}

function readVisibility(value: string | null): VehicleQuery['visibility'] {
  return value === 'visible' || value === 'hidden' ? value : 'all'
}

export function readVehicleQuery(params: URLSearchParams): VehicleQuery {
  return {
    search: params.get('q') ?? '',
    status: readStatus(params.get('status')),
    branchId: params.get('branch') || 'all',
    visibility: readVisibility(params.get('visibility')),
  }
}

export function readPage(params: URLSearchParams): number {
  const page = Number(params.get('page'))
  return Number.isInteger(page) && page > 1 ? page : 1
}

/** Default values are left out so the address stays short and shareable. */
export function writeVehicleQuery(query: VehicleQuery, page = 1): URLSearchParams {
  const params = new URLSearchParams()
  if (query.search.trim()) params.set('q', query.search)
  if (query.status !== 'all') params.set('status', query.status)
  if (query.branchId !== 'all') params.set('branch', query.branchId)
  if (query.visibility !== 'all') params.set('visibility', query.visibility)
  if (page > 1) params.set('page', String(page))
  return params
}

/** Newest first, so a car that was just added is visible on the first page. */
export function newestFirst(vehicles: OfficeVehicle[]): OfficeVehicle[] {
  return [...vehicles].sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
}
