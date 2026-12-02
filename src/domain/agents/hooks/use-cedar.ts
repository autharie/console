import { useEffect, useState } from 'react'
import { loadCedar } from '../cedar-engine'

type CedarApi = Awaited<ReturnType<typeof loadCedar>>

/** The same answer as the console's hook, without a query cache around it. */
export function useCedar(enabled: boolean) {
  const [state, setState] = useState<{ api: CedarApi | null; failed: boolean }>({
    api: null,
    failed: false,
  })

  useEffect(() => {
    if (!enabled || state.api) return

    let cancelled = false
    loadCedar().then(
      (api) => !cancelled && setState({ api, failed: false }),
      () => !cancelled && setState({ api: null, failed: true })
    )

    return () => {
      cancelled = true
    }
  }, [enabled, state.api])

  return {
    api: state.api,
    isLoading: enabled && !state.api && !state.failed,
    failed: state.failed,
  }
}
