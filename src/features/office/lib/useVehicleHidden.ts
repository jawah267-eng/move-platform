import { useCallback, useState } from 'react'
import { useToast } from '@/components/ui/Toast'
import { useOffice } from '@/features/office/context/office-context'
import { useOfficeCopy } from '@/features/office/i18n/useOfficeCopy'
import { officeErrorMessage } from '@/features/office/lib/errors'
import type { OfficeVehicle } from '@/features/office/types/office.types'

/** Hide or unhide a car and give toast feedback, including rule errors. */
export function useVehicleHidden() {
  const t = useOfficeCopy()
  const { toast } = useToast()
  const { setVehicleHidden } = useOffice()
  const [busyId, setBusyId] = useState<string | null>(null)

  const toggle = useCallback(
    async (vehicle: OfficeVehicle) => {
      const hidden = !vehicle.hidden
      setBusyId(vehicle.id)
      try {
        await setVehicleHidden(vehicle.id, hidden)
        toast({
          title: hidden ? t.cars.toast.hidden : t.cars.toast.unhidden,
          description: `${vehicle.make} ${vehicle.model}`,
        })
      } catch (error) {
        toast({
          tone: 'error',
          title: t.cars.toast.failed,
          description: officeErrorMessage(error, t.errors),
        })
      } finally {
        setBusyId(null)
      }
    },
    [setVehicleHidden, t, toast],
  )

  return { toggle, busyId }
}
