import { describe, expect, it } from 'vitest'

import type { Schemas } from '@/api/api.client'

import { codeOf, kindOf, serviceOf, statusOf, toSpans, toTraces } from './traces'

const span = (over: Partial<Schemas.SpanHit>): Schemas.SpanHit => ({
  deployment_id: 'd',
  duration_nanos: 38_000_000,
  kind: 'server',
  name: 'POST /protocol/openid-connect/token',
  parent_span_id: '',
  service_name: 'gateway',
  span_id: 's1',
  start_timestamp: '2026-12-02T10:00:00.000Z',
  status_code: 'ok',
  status_message: '',
  trace_id: 't1',
  ...over,
})

describe('traces', () => {
  it('classifies routes, services, status and code', () => {
    expect(kindOf('POST /protocol/openid-connect/token')).toBe('token')
    expect(kindOf('GET /.well-known/openid-configuration')).toBe('wk')
    expect(kindOf('GET /realms/x/account')).toBe('account')
    expect(serviceOf('postgres')).toBe('db')
    expect(serviceOf('smtp-relay')).toBe('smtp')
    expect(serviceOf('ferriskey-api')).toBe('api')
    expect(statusOf('error')).toBe('er')
    expect(statusOf('unset')).toBe('ok')
    expect(codeOf('HTTP 500 internal')).toBe('500')
    expect(codeOf('')).toBe('-')
  })

  it('rebuilds traces from the root spans only', () => {
    const traces = toTraces([
      span({}),
      span({ span_id: 's2', parent_span_id: 's1', name: 'db', service_name: 'postgres' }),
      span({
        trace_id: 't2',
        span_id: 'x1',
        status_code: 'error',
        status_message: '500',
        duration_nanos: 900_000_000,
      }),
      span({ trace_id: 't2', span_id: 'x2', parent_span_id: 'x1', service_name: 'smtp' }),
    ])
    expect(traces).toHaveLength(2)
    expect(traces[0]).toMatchObject({ id: 't1', duration: 38, status: 'ok', spans: 2, smtp: false })
    expect(traces[1]).toMatchObject({
      id: 't2',
      duration: 900,
      status: 'er',
      code: '500',
      smtp: true,
    })
  })

  it('ignores a second root for the same trace', () => {
    expect(toTraces([span({}), span({ span_id: 'again' })])).toHaveLength(1)
  })

  it('assembles the waterfall with depth, offsets and error flags', () => {
    const spans = toSpans([
      span({
        span_id: 'c',
        parent_span_id: 'b',
        start_timestamp: '2026-12-02T10:00:00.020Z',
        duration_nanos: 5_000_000,
        service_name: 'postgres',
        status_code: 'error',
      }),
      span({
        span_id: 'a',
        start_timestamp: '2026-12-02T10:00:00.000Z',
        duration_nanos: 40_000_000,
      }),
      span({
        span_id: 'b',
        parent_span_id: 'a',
        start_timestamp: '2026-12-02T10:00:00.010Z',
        duration_nanos: 30_000_000,
        service_name: 'ferriskey-api',
      }),
    ])
    expect(spans.map((s) => [s.depth, s.start, s.duration, s.service, s.error])).toEqual([
      [0, 0, 40, 'gateway', false],
      [1, 10, 30, 'api', false],
      [2, 20, 5, 'db', true],
    ])
    expect(spans[0]?.attrs['span.id']).toBe('a')
    expect(toSpans([])).toEqual([])
  })

  it('survives a parent loop', () => {
    const spans = toSpans([
      span({ span_id: 'a', parent_span_id: 'b' }),
      span({ span_id: 'b', parent_span_id: 'a' }),
    ])
    expect(spans).toHaveLength(2)
  })
})
