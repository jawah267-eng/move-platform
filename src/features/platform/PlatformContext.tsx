import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { useAuth } from '@/features/auth/AuthContext'
import {
  ensureUser,
  getPlatformState,
  resetPlatform,
  subscribePlatform,
} from '@/features/platform/platformService'
import type { PlatformState } from '@/features/platform/types'

type PlatformContextValue = {
  data: PlatformState
  reset: () => void
}

const PlatformContext = createContext<PlatformContextValue | null>(null)

export function PlatformProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth()
  const [data, setData] = useState<PlatformState>(() => getPlatformState())

  useEffect(() => subscribePlatform(() => setData(getPlatformState())), [])

  useEffect(() => {
    if (!user) return
    ensureUser({
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
    })
    setData(getPlatformState())
  }, [user])

  const reset = useCallback(() => {
    resetPlatform()
    setData(getPlatformState())
  }, [])

  const value = useMemo(() => ({ data, reset }), [data, reset])

  return <PlatformContext.Provider value={value}>{children}</PlatformContext.Provider>
}

export function usePlatform(): PlatformContextValue {
  const context = useContext(PlatformContext)
  if (!context) {
    throw new Error('usePlatform must be used inside a PlatformProvider')
  }
  return context
}
