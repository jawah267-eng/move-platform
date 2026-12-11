import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import {
  OfficeContext,
  type OfficeContextValue,
} from '@/features/office/context/office-context'
import { computeOfficeStats } from '@/features/office/lib/selectors'
import { officeService, type OfficeData } from '@/features/office/services/officeService'
import type {
  Branch,
  BranchInput,
  HandoverInput,
  OfficeBookingCase,
  OfficeVehicle,
  ReturnInput,
  VehicleInput,
  VehicleStatus,
} from '@/features/office/types/office.types'

function fetchAll() {
  return officeService.getOfficeData()
}

function upsert<T extends { id: string }>(list: T[], next: T): T[] {
  return list.some((item) => item.id === next.id)
    ? list.map((item) => (item.id === next.id ? next : item))
    : [...list, next]
}

export function OfficeProvider({ children }: { children: ReactNode }) {
  const [office, setOffice] = useState<OfficeData['office']>(null)
  const [linked, setLinked] = useState(true)
  const [vehicles, setVehicles] = useState<OfficeVehicle[]>([])
  const [branches, setBranches] = useState<Branch[]>([])
  const [records, setRecords] = useState<OfficeBookingCase[]>([])
  const [now, setNow] = useState(() => new Date())
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)

  const apply = useCallback((data: OfficeData) => {
    setOffice(data.office)
    setLinked(data.linked)
    setVehicles(data.vehicles)
    setBranches(data.branches)
    setRecords(data.bookings)
    setNow(new Date())
  }, [])

  const reload = useCallback(async () => {
    setLoading(true)
    setError(false)
    try {
      apply(await fetchAll())
    } catch {
      setError(true)
    } finally {
      setLoading(false)
    }
  }, [apply])

  useEffect(() => {
    let cancelled = false

    fetchAll()
      .then((data) => {
        if (!cancelled) apply(data)
      })
      .catch(() => {
        if (!cancelled) setError(true)
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [apply])

  // Bookings are re-joined so vehicle and branch edits show up everywhere.
  const bookings = useMemo(
    () =>
      records.map((record) => ({
        ...record,
        vehicle:
          vehicles.find((item) => item.id === record.vehicleId) ?? record.vehicle,
        branch:
          branches.find((item) => item.id === record.branchId) ?? record.branch,
      })),
    [records, vehicles, branches],
  )

  const mergeVehicle = useCallback((next: OfficeVehicle) => {
    setVehicles((current) => upsert(current, next))
    return next
  }, [])

  const mergeBooking = useCallback((next: OfficeBookingCase) => {
    setRecords((current) => upsert(current, next))
    // Handover and return also change the vehicle status.
    setVehicles((current) => upsert(current, next.vehicle))
    setNow(new Date())
    return next
  }, [])

  const saveBranch = useCallback(async (input: BranchInput, id?: string) => {
    const next = await officeService.saveBranch(input, id)
    setBranches((current) => upsert(current, next))
    return next
  }, [])

  const saveVehicle = useCallback(
    async (input: VehicleInput, id?: string) =>
      mergeVehicle(await officeService.saveVehicle(input, id)),
    [mergeVehicle],
  )

  const setVehicleHidden = useCallback(
    async (id: string, hidden: boolean) =>
      mergeVehicle(await officeService.setVehicleHidden(id, hidden)),
    [mergeVehicle],
  )

  const setVehicleStatus = useCallback(
    async (id: string, status: VehicleStatus) =>
      mergeVehicle(await officeService.setVehicleStatus(id, status)),
    [mergeVehicle],
  )

  const setVehiclePrice = useCallback(
    async (id: string, dailyRate: number) =>
      mergeVehicle(await officeService.setVehiclePrice(id, dailyRate)),
    [mergeVehicle],
  )

  const acceptBooking = useCallback(
    async (id: string) => mergeBooking(await officeService.acceptBooking(id)),
    [mergeBooking],
  )

  const rejectBooking = useCallback(
    async (id: string, reason: string) =>
      mergeBooking(await officeService.rejectBooking(id, reason)),
    [mergeBooking],
  )

  const recordHandover = useCallback(
    async (id: string, input: HandoverInput) =>
      mergeBooking(await officeService.recordHandover(id, input)),
    [mergeBooking],
  )

  const recordReturn = useCallback(
    async (id: string, input: ReturnInput) =>
      mergeBooking(await officeService.recordReturn(id, input)),
    [mergeBooking],
  )

  const stats = useMemo(
    () => computeOfficeStats(vehicles, bookings, now),
    [vehicles, bookings, now],
  )

  const value = useMemo<OfficeContextValue>(
    () => ({
      office,
      linked,
      vehicles,
      branches,
      bookings,
      stats,
      loading,
      error,
      reload,
      saveBranch,
      saveVehicle,
      setVehicleHidden,
      setVehicleStatus,
      setVehiclePrice,
      acceptBooking,
      rejectBooking,
      recordHandover,
      recordReturn,
    }),
    [
      office,
      linked,
      vehicles,
      branches,
      bookings,
      stats,
      loading,
      error,
      reload,
      saveBranch,
      saveVehicle,
      setVehicleHidden,
      setVehicleStatus,
      setVehiclePrice,
      acceptBooking,
      rejectBooking,
      recordHandover,
      recordReturn,
    ],
  )

  return (
    <OfficeContext.Provider value={value}>{children}</OfficeContext.Provider>
  )
}
