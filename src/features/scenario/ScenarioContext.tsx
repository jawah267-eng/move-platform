import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import {
  getScenarioError,
  getScenarioState,
  loadScenario,
  resetScenario,
  subscribeScenario,
} from '@/features/scenario/service'
import type { ScenarioState } from '@/features/scenario/types'

type ScenarioContextValue = {
  /** Most recent dispute visible to the user, or null when none is. */
  state: ScenarioState | null
  loading: boolean
  error: string | null
  /** Reload the case from the database (discards local-only steps). */
  reset: () => Promise<void>
  reload: () => Promise<void>
}

const ScenarioContext = createContext<ScenarioContextValue | null>(null)

export function ScenarioProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<ScenarioState | null>(() =>
    getScenarioState(),
  )
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(
    () =>
      subscribeScenario(() => {
        setState(getScenarioState())
        setError(getScenarioError())
      }),
    [],
  )

  useEffect(() => {
    let cancelled = false
    loadScenario().finally(() => {
      if (!cancelled) setLoading(false)
    })
    return () => {
      cancelled = true
    }
  }, [])

  const reset = useCallback(async () => {
    setLoading(true)
    try {
      await resetScenario()
    } finally {
      setLoading(false)
    }
  }, [])

  const value = useMemo(
    () => ({ state, loading, error, reset, reload: reset }),
    [state, loading, error, reset],
  )

  return <ScenarioContext.Provider value={value}>{children}</ScenarioContext.Provider>
}

export function useScenario(): ScenarioContextValue {
  const context = useContext(ScenarioContext)
  if (!context) {
    throw new Error('useScenario must be used inside a ScenarioProvider')
  }
  return context
}
