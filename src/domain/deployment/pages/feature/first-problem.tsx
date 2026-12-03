import { ErrorState, Loading } from './query-state'

type Gate = {
  isLoading: boolean
  error: unknown
  refetch: () => unknown
}

export function firstProblem(...queries: Gate[]) {
  const failed = queries.find((q) => q.error)
  if (failed) return <ErrorState error={failed.error} onRetry={() => void failed.refetch()} />
  if (queries.some((q) => q.isLoading)) return <Loading />
  return null
}
