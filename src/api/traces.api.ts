import { keepPreviousData, useQuery } from '@tanstack/react-query'
import type { Schemas } from '@/api/api.client'
import type { TraceQuery } from '@/data/observability/traces'
import { respond } from './mock/respond'
import { tracesDb } from './mock/traces.db'

export const traceKeys = {
  search: (deploymentId: string, query: TraceQuery) =>
    ['traces', 'search', deploymentId, query] as const,
  detail: (traceId: string | null) => ['traces', 'detail', traceId] as const,
}

export const useSearchTraces = (deploymentId: string, query: TraceQuery) =>
  useQuery({
    queryKey: traceKeys.search(deploymentId, query),
    queryFn: () => respond(tracesDb.search(deploymentId, query)),
    placeholderData: keepPreviousData,
  })

export function useGetTrace(
  _organisationId: string | null,
  traceId: string | null,
  enabled: boolean
): { isLoading: boolean; data: Schemas.TraceDetail | undefined } {
  const query = useQuery({
    queryKey: traceKeys.detail(traceId),
    queryFn: () => respond({ trace_id: traceId ?? '', spans: tracesDb.spansOf(traceId ?? '') }),
    enabled: enabled && traceId !== null,
  })

  return { isLoading: query.isLoading, data: query.data }
}
