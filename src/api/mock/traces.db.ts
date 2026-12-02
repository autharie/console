import type { Schemas } from '@/api/api.client'
import { searchTraces, traceById, traceCorpus, type TraceQuery } from '@/data/observability/traces'

interface TracesDb {
  search: (deploymentId: string, query: TraceQuery) => Schemas.TraceSearchResult
  spansOf: (traceId: string) => Schemas.SpanHit[]
}

export const tracesDb: TracesDb = {
  search: (deploymentId, query) => searchTraces(traceCorpus(deploymentId), query),
  spansOf: (traceId) => traceById(traceId),
}
