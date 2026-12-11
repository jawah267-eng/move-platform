import { createContext, useContext } from 'react'
import type { OfficeStats } from '@/features/office/lib/selectors'
import type {
  Branch,
  BranchInput,
  HandoverInput,
  OfficeBookingCase,
  OfficeVehicle,
  RentalOffice,
  ReturnInput,
  VehicleInput,
  VehicleStatus,
} from '@/features/office/types/office.types'

export type OfficeContextValue = {
  /** The office linked to the signed-in profile, or null when not linked yet. */
  office: RentalOffice | null
  linked: boolean
  vehicles: OfficeVehicle[]
  branches: Branch[]
  bookings: OfficeBookingCase[]
  stats: OfficeStats
  loading: boolean
  error: boolean
  reload: () => Promise<void>
  saveBranch: (input: BranchInput, id?: string) => Promise<Branch>
  saveVehicle: (input: VehicleInput, id?: string) => Promise<OfficeVehicle>
  setVehicleHidden: (id: string, hidden: boolean) => Promise<OfficeVehicle>
  setVehicleStatus: (id: string, status: VehicleStatus) => Promise<OfficeVehicle>
  setVehiclePrice: (id: string, dailyRate: number) => Promise<OfficeVehicle>
  acceptBooking: (id: string) => Promise<OfficeBookingCase>
  rejectBooking: (id: string, reason: string) => Promise<OfficeBookingCase>
  recordHandover: (id: string, input: HandoverInput) => Promise<OfficeBookingCase>
  recordReturn: (id: string, input: ReturnInput) => Promise<OfficeBookingCase>
}

export const OfficeContext = createContext<OfficeContextValue | null>(null)

export function useOffice(): OfficeContextValue {
  const context = useContext(OfficeContext)
  if (!context) {
    throw new Error('useOffice must be used inside an OfficeProvider')
  }
  return context
}
