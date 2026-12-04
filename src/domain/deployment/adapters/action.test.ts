import { describe, expect, it } from 'vitest'

import type { Schemas } from '@/api/api.client'

import { actionDetailOf, actionRowOf, failureText, statusOf } from './action'

const now = Date.parse('2026-12-02T10:00:00Z')

const action = (over: Partial<Schemas.Action> = {}): Schemas.Action => ({
  id: 'a1',
  action_type: 'deployment.upgrade',
  dataplane_id: 'dp',
  metadata: {
    constraints: {},
    created_at: '2026-12-02T09:30:00Z',
    source: 'System',
  },
  payload: { data: null },
  status: 'Pending',
  target: { id: 'dep', kind: 'Deployment' },
  version: 1,
  ...over,
})

describe('action', () => {
  it('maps every status to a tone and label', () => {
    expect(statusOf('Pending')).toEqual({ tone: 'neutral', label: 'Pending' })
    expect(statusOf({ Leased: { until: 'x' } })).toEqual({ tone: 'in', label: 'Leased' })
    expect(statusOf({ Pulled: { agent_id: 'g', at: 'x' } })).toEqual({
      tone: 'in',
      label: 'Picked up',
    })
    expect(statusOf({ Published: { at: 'x' } })).toEqual({
      tone: 'ok',
      label: 'Sent to data plane',
    })
    expect(statusOf({ Failed: { at: 'x', reason: 'Timeout' } })).toEqual({
      tone: 'er',
      label: 'Failed',
    })
  })

  it('names failure reasons', () => {
    expect(failureText('InvalidPayload')).toBe('The request was invalid')
    expect(failureText('UnsupportedAction')).toBe('The data plane does not support this action')
    expect(failureText('PublishFailed')).toBe('The result could not be published')
    expect(failureText('Timeout')).toBe('The data plane did not answer in time')
    expect(failureText({ InternalError: 'boom' })).toBe('boom')
  })

  it('builds a row', () => {
    expect(actionRowOf(action(), now)).toEqual({
      id: 'a1',
      kind: 'Deployment upgrade',
      status: { tone: 'neutral', label: 'Pending' },
      createdAt: '30 min ago',
    })
  })

  it('humanises odd kinds', () => {
    expect(actionRowOf(action({ action_type: 'backup_snapshot' }), now).kind).toBe(
      'Backup snapshot'
    )
    expect(actionRowOf(action({ action_type: '' }), now).kind).toBe('Action')
  })

  it('lists the timestamps reached so far', () => {
    const pending = actionDetailOf(action(), now)
    expect(pending.steps).toEqual([{ label: 'Created', at: '2026-12-02 09:30 UTC' }])

    const failed = actionDetailOf(
      action({ status: { Failed: { at: '2026-12-02T09:45:00Z', reason: 'Timeout' } } }),
      now
    )
    expect(failed.steps).toEqual([
      { label: 'Created', at: '2026-12-02 09:30 UTC' },
      { label: 'Failed', at: '2026-12-02 09:45 UTC' },
    ])
    expect(failed.failure).toBe('The data plane did not answer in time')

    const leased = actionDetailOf(
      action({ status: { Leased: { until: '2026-12-02T09:35:00Z' } } }),
      now
    )
    expect(leased.steps[1]).toEqual({ label: 'Leased until', at: '2026-12-02 09:35 UTC' })
    expect(leased.failure).toBeNull()

    const published = actionDetailOf(
      action({ status: { Published: { at: '2026-12-02T09:40:00Z' } } }),
      now
    )
    expect(published.steps[1]).toEqual({ label: 'Published', at: '2026-12-02 09:40 UTC' })

    const pulled = actionDetailOf(
      action({ status: { Pulled: { agent_id: 'g', at: '2026-12-02T09:32:00Z' } } }),
      now
    )
    expect(pulled.steps[1]).toEqual({ label: 'Picked up', at: '2026-12-02 09:32 UTC' })
  })
})
