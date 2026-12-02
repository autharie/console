import type { Schemas } from '@/api/api.client'
import { traceById } from '@/data/observability/traces'

/**
 * Every span of one trace, for the waterfall.
 *
 * The console's version is a react-query hook; this one answers at once from
 * the fixtures, with the two fields `TraceTable` reads off the query.
 */
export function useGetTrace(
  _organisationId: string | null,
  traceId: string | null,
  enabled: boolean
): { isLoading: boolean; data: Schemas.TraceDetail | undefined } {
  if (!enabled || !traceId) return { isLoading: false, data: undefined }

  return { isLoading: false, data: { trace_id: traceId, spans: traceById(traceId) } }
}
