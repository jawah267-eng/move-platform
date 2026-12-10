import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { getScenarioState, resetScenario, subscribeScenario } from '@/features/scenario/service'
import type { ScenarioState } from '@/features/scenario/types'

type ScenarioContextValue = {
  state: ScenarioState
  reset: () => void
}

const ScenarioContext = createContext<ScenarioContextValue | null>(null)

export function ScenarioProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<ScenarioState>(() => getScenarioState())

  useEffect(() => subscribeScenario(() => setState(getScenarioState())), [])

  const reset = useCallback(() => {
    resetScenario()
    setState(getScenarioState())
  }, [])

  const value = useMemo(() => ({ state, reset }), [state, reset])

  return <ScenarioContext.Provider value={value}>{children}</ScenarioContext.Provider>
}

export function useScenario(): ScenarioContextValue {
  const context = useContext(ScenarioContext)
  if (!context) {
    throw new Error('useScenario must be used inside a ScenarioProvider')
  }
  return context
}
