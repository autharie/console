import type { Schemas } from '@/api/api.client'

import type { ServiceKey, Span, Trace, TraceKind, TraceStatus } from '../types'

const KINDS: ReadonlyArray<readonly [RegExp, TraceKind]> = [
  [/token/i, 'token'],
  [/userinfo/i, 'userinfo'],
  [/well-known|openid-configuration/i, 'wk'],
  [/login-actions|authenticate|\/auth/i, 'auth'],
  [/\/admin/i, 'admin'],
  [/mcp/i, 'mcp'],
  [/account/i, 'account'],
]

export const kindOf = (name: string): TraceKind =>
  KINDS.find(([pattern]) => pattern.test(name))?.[1] ?? 'admin'

export const statusOf = (code: string): TraceStatus =>
  code.toLowerCase() === 'error' ? 'er' : 'ok'

const SERVICES: ReadonlyArray<readonly [RegExp, ServiceKey]> = [
  [/smtp|mail/i, 'smtp'],
  [/postgres|\bdb\b|sql|database/i, 'db'],
  [/crypto|argon|jwt|sign/i, 'crypto'],
  [/policy|cedar/i, 'policy'],
  [/cache|redis/i, 'cache'],
  [/gateway|envoy|proxy/i, 'gateway'],
]

export const serviceOf = (name: string): ServiceKey =>
  SERVICES.find(([pattern]) => pattern.test(name))?.[1] ?? 'api'

const NUMERIC = /\b([1-5]\d{2})\b/

export const codeOf = (message: string): string => NUMERIC.exec(message)?.[1] ?? '-'

const nanosToMs = (nanos: number) => nanos / 1e6

export function toTraces(hits: ReadonlyArray<Schemas.SpanHit>): Trace[] {
  const smtp = new Set(
    hits.filter((h) => serviceOf(h.service_name) === 'smtp').map((h) => h.trace_id)
  )
  const counts = new Map<string, number>()
  hits.forEach((h) => counts.set(h.trace_id, (counts.get(h.trace_id) ?? 0) + 1))
  const seen = new Set<string>()
  const traces: Trace[] = []
  for (const hit of hits) {
    if (hit.parent_span_id !== '' || seen.has(hit.trace_id)) continue
    seen.add(hit.trace_id)
    traces.push({
      id: hit.trace_id,
      op: hit.name,
      kind: kindOf(hit.name),
      duration: nanosToMs(hit.duration_nanos),
      status: statusOf(hit.status_code),
      code: codeOf(hit.status_message),
      t: Date.parse(hit.start_timestamp),
      realm: '',
      client: '',
      smtp: smtp.has(hit.trace_id),
      spans: counts.get(hit.trace_id) ?? 1,
    })
  }
  return traces
}

function depthOf(span: Schemas.SpanHit, byId: Map<string, Schemas.SpanHit>): number {
  let depth = 0
  let cursor = span
  const guard = new Set<string>()
  while (cursor.parent_span_id !== '' && !guard.has(cursor.span_id)) {
    guard.add(cursor.span_id)
    const parent = byId.get(cursor.parent_span_id)
    if (!parent) break
    depth += 1
    cursor = parent
  }
  return depth
}

export function toSpans(spans: ReadonlyArray<Schemas.SpanHit>): Span[] {
  if (!spans.length) return []
  const byId = new Map(spans.map((s) => [s.span_id, s]))
  const origin = Math.min(...spans.map((s) => Date.parse(s.start_timestamp)))
  return [...spans]
    .sort((a, b) => Date.parse(a.start_timestamp) - Date.parse(b.start_timestamp))
    .map((s) => ({
      name: s.name,
      service: serviceOf(s.service_name),
      depth: depthOf(s, byId),
      start: Date.parse(s.start_timestamp) - origin,
      duration: Math.max(0.3, nanosToMs(s.duration_nanos)),
      attrs: attrsOf(s),
      error: s.status_code.toLowerCase() === 'error',
    }))
}

function attrsOf(span: Schemas.SpanHit): Record<string, string> {
  const attrs: Record<string, string> = { 'service.name': span.service_name }
  if (span.kind) attrs.kind = span.kind
  if (span.status_code) attrs['status.code'] = span.status_code
  if (span.status_message) attrs['status.message'] = span.status_message
  attrs['span.id'] = span.span_id
  return attrs
}
