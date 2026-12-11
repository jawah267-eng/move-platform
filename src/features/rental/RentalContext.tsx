import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { supabase } from '@/lib/supabase'
import { isDispute, isOpen } from './flow'
import {
  fetchCars,
  fetchMyBookings,
  fetchRenterProfile,
} from './rentalService'
import type { Booking, Car, RenterProfile } from './types'

type RentalValue = {
  cars: Car[]
  carsLoading: boolean
  carsError: string | null
  getCar: (id: string) => Car | undefined
  bookings: Booking[]
  bookingsLoading: boolean
  bookingsError: string | null
  activeBooking?: Booking
  disputeBooking?: Booking
  /** Signed-in auth user id, null for a guest (null also while authLoading). */
  userId: string | null
  authLoading: boolean
  renter: RenterProfile | null
  upsertBooking: (b: Booking) => void
  refresh: () => Promise<void>
  /** Kept for the layout button: now re-reads live data instead of resetting a demo. */
  reset: () => void
}

const RentalContext = createContext<RentalValue | null>(null)

export function RentalProvider({ children }: { children: ReactNode }) {
  const [cars, setCars] = useState<Car[]>([])
  const [carsLoading, setCarsLoading] = useState(true)
  const [carsError, setCarsError] = useState<string | null>(null)
  const [bookings, setBookings] = useState<Booking[]>([])
  const [bookingsLoading, setBookingsLoading] = useState(true)
  const [bookingsError, setBookingsError] = useState<string | null>(null)
  const [userId, setUserId] = useState<string | null>(null)
  const [authLoading, setAuthLoading] = useState(true)
  const [renter, setRenter] = useState<RenterProfile | null>(null)
  const userIdRef = useRef<string | null>(null)

  const loadCars = useCallback(async () => {
    setCarsLoading(true)
    try {
      setCars(await fetchCars())
      setCarsError(null)
    } catch (error) {
      setCarsError(error instanceof Error ? error.message : 'load_failed')
    } finally {
      setCarsLoading(false)
    }
  }, [])

  const loadUserData = useCallback(async (uid: string | null) => {
    if (!uid) {
      setBookings([])
      setRenter(null)
      setBookingsLoading(false)
      return
    }
    setBookingsLoading(true)
    try {
      const [myBookings, profile] = await Promise.all([
        fetchMyBookings(uid),
        fetchRenterProfile(uid).catch(() => null),
      ])
      if (userIdRef.current !== uid) return
      setBookings(myBookings)
      setRenter(profile)
      setBookingsError(null)
    } catch (error) {
      if (userIdRef.current !== uid) return
      setBookingsError(error instanceof Error ? error.message : 'load_failed')
    } finally {
      if (userIdRef.current === uid) setBookingsLoading(false)
    }
  }, [])

  useEffect(() => {
    void loadCars()
  }, [loadCars])

  useEffect(() => {
    let cancelled = false
    supabase.auth
      .getUser()
      .then(({ data }) => {
        if (cancelled) return
        const uid = data.user?.id ?? null
        userIdRef.current = uid
        setUserId(uid)
        setAuthLoading(false)
        void loadUserData(uid)
      })
      .catch(() => {
        if (cancelled) return
        setAuthLoading(false)
        setBookingsLoading(false)
      })
    const { data: subscription } = supabase.auth.onAuthStateChange((_event, session) => {
      const uid = session?.user?.id ?? null
      if (uid === userIdRef.current) return
      userIdRef.current = uid
      setUserId(uid)
      setAuthLoading(false)
      void loadUserData(uid)
    })
    return () => {
      cancelled = true
      subscription.subscription.unsubscribe()
    }
  }, [loadUserData])

  const refresh = useCallback(async () => {
    await Promise.all([loadCars(), loadUserData(userIdRef.current)])
  }, [loadCars, loadUserData])

  const upsertBooking = useCallback((b: Booking) => {
    setBookings((prev) =>
      prev.some((x) => x.id === b.id) ? prev.map((x) => (x.id === b.id ? b : x)) : [b, ...prev],
    )
  }, [])

  const reset = useCallback(() => {
    void refresh()
  }, [refresh])

  const value = useMemo<RentalValue>(
    () => ({
      cars,
      carsLoading,
      carsError,
      getCar: (id: string) => cars.find((car) => car.id === id),
      bookings,
      bookingsLoading,
      bookingsError,
      activeBooking: bookings.find(isOpen),
      disputeBooking: bookings.find(isDispute),
      userId,
      authLoading,
      renter,
      upsertBooking,
      refresh,
      reset,
    }),
    [
      cars,
      carsLoading,
      carsError,
      bookings,
      bookingsLoading,
      bookingsError,
      userId,
      authLoading,
      renter,
      upsertBooking,
      refresh,
      reset,
    ],
  )

  return <RentalContext.Provider value={value}>{children}</RentalContext.Provider>
}

export function useRental(): RentalValue {
  const ctx = useContext(RentalContext)
  if (!ctx) throw new Error('useRental must be used inside RentalProvider')
  return ctx
}
