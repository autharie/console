import { ErrorState, LoadingState } from './query-states'

type Gated = { isLoading: boolean; error: Error | null; refetch?: () => unknown }

export function gate(...queries: Gated[]) {
  const failed = queries.find((q) => q.error)
  if (failed?.error) {
    return <ErrorState error={failed.error} onRetry={() => void failed.refetch?.()} />
  }
  if (queries.some((q) => q.isLoading)) return <LoadingState />
  return null
}
