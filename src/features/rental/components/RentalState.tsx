import { useEffect } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { Button } from '@/components/ui/Button'
import { useRental } from '../RentalContext'
import { rt } from '../strings'

export function RentalLoading() {
  return (
    <div className="container-page py-10">
      <section
        role="status"
        className="mx-auto max-w-2xl rounded-[1.5rem] border border-stone bg-linen p-8 text-center text-sm text-olive"
      >
        {rt.common.loading}
      </section>
    </div>
  )
}

export function RentalLoadError() {
  const { refresh } = useRental()
  return (
    <div className="container-page py-10">
      <section
        role="alert"
        className="mx-auto max-w-2xl rounded-[1.5rem] border border-stone bg-linen p-8 text-center"
      >
        <p className="text-sm leading-7 text-olive">{rt.common.loadError}</p>
        <Button type="button" size="lg" className="mt-6" onClick={() => void refresh()}>
          {rt.common.retry}
        </Button>
      </section>
    </div>
  )
}

/**
 * Booking steps need a signed-in renter (RLS: renter_profile_id = auth.uid()).
 * Guests are sent to login with the intended destination preserved, matching
 * RequireAuth's /login?redirect= pattern. Returns true while the redirect
 * (or the auth check) is still pending so callers can render a placeholder.
 */
export function useGuestRedirect(): boolean {
  const { userId, authLoading } = useRental()
  const navigate = useNavigate()
  const location = useLocation()
  const guest = !authLoading && !userId

  useEffect(() => {
    if (!guest) return
    const redirect = `${location.pathname}${location.search}`
    navigate(`/login?redirect=${encodeURIComponent(redirect)}`, { replace: true })
  }, [guest, location.pathname, location.search, navigate])

  return authLoading || guest
}
