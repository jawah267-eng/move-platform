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
  getPlatformStatus,
  refreshPlatform,
  subscribePlatform,
} from '@/features/platform/platformService'
import type { PlatformState } from '@/features/platform/types'

type PlatformContextValue = {
  data: PlatformState
  loading: boolean
  error: string | null
  refresh: () => Promise<void>
}

const PlatformContext = createContext<PlatformContextValue | null>(null)

export function PlatformProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth()
  const [data, setData] = useState<PlatformState>(() => getPlatformState())
  const [status, setStatus] = useState(() => getPlatformStatus())

  useEffect(
    () =>
      subscribePlatform(() => {
        setData(getPlatformState())
        setStatus(getPlatformStatus())
      }),
    [],
  )

  // Load on mount and whenever the signed-in user changes (RLS scope changes
  // with the session, so sign-in/out must refetch; sign-out clears gated rows).
  const userId = user?.id ?? null
  useEffect(() => {
    void refreshPlatform()
  }, [userId])

  useEffect(() => {
    if (!user) return
    void ensureUser({
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
    }).catch(() => undefined)
  }, [user])

  const refresh = useCallback(() => refreshPlatform(true), [])

  const value = useMemo(
    () => ({ data, loading: status.loading, error: status.error, refresh }),
    [data, status, refresh],
  )

  return <PlatformContext.Provider value={value}>{children}</PlatformContext.Provider>
}

export function usePlatform(): PlatformContextValue {
  const context = useContext(PlatformContext)
  if (!context) {
    throw new Error('usePlatform must be used inside a PlatformProvider')
  }
  return context
}
