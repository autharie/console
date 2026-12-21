import { describe, expect, it } from 'vitest'

import type { Schemas } from '@/api/api.client'

import { applicationType, pagedTotal, toApplication } from './application'
import { decisionTime, toDecisionRow } from './decision'
import { deliveryStatus, toDelivery } from './delivery'
import { parseAdminAccess, parseApplicationPage, parseJson } from './iam-result'
import { hasPendingPolicy, policyNote, sortPolicies, toPolicy } from './policy'
import { requestOutcome } from './webhook'

const NOW = Date.parse('2026-03-10T12:00:00Z')

const decision = (over: Partial<Schemas.AgentDecision>): Schemas.AgentDecision =>
  ({
    request_id: 'r1',
    agent: 'a',
    method: 'tools/call',
    tool: null,
    decision: 'allow',
    policies: [],
    reason: null,
    time: '2026-03-10T11:00:00Z',
    ...over,
  }) as Schemas.AgentDecision

describe('decision', () => {
  it('shows a day for old decisions and a dash for invalid dates', () => {
    expect(decisionTime('2026-03-01T08:00:00Z', NOW)).toMatch(/Mar/)
    expect(decisionTime('nope', NOW)).toBe('—')
  })

  it('falls back to the method when no tool is named', () => {
    expect(toDecisionRow(decision({}), [], NOW).tool).toBe('tools/call')
  })

  it('ignores unknown policy ids and keeps the deny reason apart', () => {
    const policies = [{ id: 'p1' }, { id: 'p2' }]
    const allowed = toDecisionRow(decision({ policies: ['p2', 'gone'] }), policies, NOW)
    expect(allowed).toMatchObject({ tone: 'ok', label: 'Allowed by #2' })
    const denied = toDecisionRow(
      decision({ decision: 'deny', policies: ['p1'], reason: 'off hours' }),
      policies,
      NOW
    )
    expect(denied).toMatchObject({ tone: 'er', label: 'Refused by #1', reason: 'off hours' })
    expect(toDecisionRow(decision({ decision: 'deny' }), policies, NOW).label).toBe('Refused')
  })
})

describe('delivery', () => {
  it('treats unknown statuses as waiting', () => {
    expect(deliveryStatus('succeeded')).toBe('ok')
    expect(deliveryStatus('failed')).toBe('er')
    expect(deliveryStatus('pending' as Schemas.DeliveryStatus)).toBe('wa')
  })

  it('maps a missing last error to null', () => {
    const source = {
      delivery_id: 'd',
      webhook_id: 'w',
      event: 'e',
      created_at: '2026-03-10T11:00:00Z',
      updated_at: '2026-03-10T11:01:00Z',
      status: 'failed',
      attempt_count: 2,
    } as Schemas.WebhookDelivery
    expect(toDelivery(source).api.lastError).toBeNull()
  })
})

describe('application and results', () => {
  it('prefers machine to machine over public', () => {
    expect(
      applicationType({ serviceAccountEnabled: true, publicClient: true, clientType: 'public' })
    ).toBe('Machine to machine')
    expect(
      applicationType({
        serviceAccountEnabled: false,
        publicClient: false,
        clientType: 'confidential',
      })
    ).toBe('Server-rendered web app')
  })

  it('maps redirect entries to their values', () => {
    const uris = ['https://a.test/cb']
    const app = toApplication(
      {
        id: '1',
        name: 'n',
        clientId: 'c',
        serviceAccountEnabled: false,
        publicClient: true,
      } as Parameters<typeof toApplication>[0],
      { redirectUris: uris.map((value) => ({ value })) }
    )
    expect(app.redirectUris).toEqual(uris)
    expect(app.usageUnit).toBe('sign-ins')
  })

  it('computes a total that is exact on the last page', () => {
    expect(pagedTotal(2, 10, 4, false)).toBe(14)
    expect(pagedTotal(1, 10, 10, true)).toBe(11)
  })

  it('rejects an admin access missing the secret', () => {
    expect(() => parseAdminAccess({ client_id: 'a' })).toThrow()
    expect(() => parseAdminAccess(null)).toThrow()
    expect(() => parseApplicationPage(null)).toThrow()
    expect(() => parseJson('')).toThrow()
  })
})

describe('policy', () => {
  const policy = (over: Partial<Schemas.AgentPolicy>): Schemas.AgentPolicy =>
    ({
      id: 'p',
      cedar: 'forbid (principal, action, resource);',
      created_at: '2026-03-10T10:00:00Z',
      ...over,
    }) as Schemas.AgentPolicy

  it('reads the effect from the cedar text without a rule and keeps the code', () => {
    const view = toPolicy(policy({}))
    expect(view.effect).toBe('forbid')
    expect(view.match).toEqual({ agent: '', tools: [] })
    expect(view.segments).toEqual([{ text: 'forbid (principal, action, resource);', kind: 'code' }])
  })

  it('falls back to the cedar text on a malformed rule match', () => {
    const view = toPolicy(
      policy({ rule: { effect: 'permit', match: { agent: 1, tools: [] } } as never })
    )
    expect(view.effect).toBe('permit')
    expect(view.match.agent).toBe('')
  })

  it('notes the phase and sorts oldest first', () => {
    expect(policyNote({ phase: 'Failed', message: 'bad cedar' })).toBe('Failed: bad cedar')
    expect(policyNote({ phase: 'Pending', message: undefined })).toBe('Applying')
    const sorted = sortPolicies([
      policy({ id: 'b', created_at: '2026-03-10T12:00:00Z' }),
      policy({ id: 'a' }),
    ])
    expect(sorted.map((p) => p.id)).toEqual(['a', 'b'])
    expect(hasPendingPolicy([policy({ phase: 'Applied' })])).toBe(false)
    expect(hasPendingPolicy([policy({})])).toBe(true)
  })
})

describe('request outcome', () => {
  it('reports a request that is not in the list as missing', () => {
    expect(requestOutcome({ requests: [] }, 'x')).toEqual({ outcome: 'missing', message: null })
  })
})
