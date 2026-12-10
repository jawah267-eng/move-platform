import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { isDispute, isOpen } from './flow'
import { seedBookings } from './mockData'
import type { Booking } from './types'

const KEY = 'move.demo.v1'

type RentalValue = {
  bookings: Booking[]
  activeBooking?: Booking
  disputeBooking?: Booking
  upsertBooking: (b: Booking) => void
  reset: () => void
}

const RentalContext = createContext<RentalValue | null>(null)

function load(): Booking[] {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) return JSON.parse(raw) as Booking[]
  } catch {
    /* storage unavailable: fall back to seed */
  }
  return seedBookings
}

export function RentalProvider({ children }: { children: ReactNode }) {
  const [bookings, setBookings] = useState<Booking[]>(load)

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(bookings))
    } catch {
      /* ignore */
    }
  }, [bookings])

  const upsertBooking = useCallback((b: Booking) => {
    setBookings((prev) =>
      prev.some((x) => x.id === b.id) ? prev.map((x) => (x.id === b.id ? b : x)) : [b, ...prev],
    )
  }, [])

  const reset = useCallback(() => setBookings(seedBookings), [])

  const value = useMemo<RentalValue>(
    () => ({
      bookings,
      activeBooking: bookings.find(isOpen),
      disputeBooking: bookings.find(isDispute),
      upsertBooking,
      reset,
    }),
    [bookings, upsertBooking, reset],
  )

  return <RentalContext.Provider value={value}>{children}</RentalContext.Provider>
}

export function useRental(): RentalValue {
  const ctx = useContext(RentalContext)
  if (!ctx) throw new Error('useRental must be used inside RentalProvider')
  return ctx
}