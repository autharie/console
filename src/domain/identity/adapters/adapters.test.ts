import { describe, expect, it } from 'vitest'

import type { Schemas } from '@/api/api.client'

import fixture from '@/lib/sealing/fixtures/iam-envelope.json'
import { applicationType, pagedTotal, toApplication } from './application'
import { toDecisionRow } from './decision'
import { deliveryStatus, sortDeliveries, toDelivery } from './delivery'
import {
  parseAdminAccess,
  parseApplicationDetail,
  parseApplicationPage,
  parseJson,
} from './iam-result'
import { hasPendingPolicy, policyName, policyNote, toPolicy, toPolicyRequest } from './policy'
import {
  endpointsOfRealm,
  hasPendingWebhook,
  requestOutcome,
  secretRotated,
  toEndpoint,
  toWebhookRequest,
} from './webhook'
import { endpointHealth } from '../lib/webhooks'

describe('IAM results', () => {
  it('parses the page the Rust operator seals', () => {
    const page = parseApplicationPage(fixture.plaintext)
    expect(page.nextPage).toBe(2)
    expect(page.items[0]).toMatchObject({
      id: '0b9ad3c4-4a5f-4c3b-8d57-0b2d6d9e1a22',
      clientId: 'app-0b9ad3c4-4a5f-4c3b-8d57-0b2d6d9e1a22',
      serviceAccountEnabled: true,
      publicClient: false,
    })
  })

  it('has no next page when the key is absent', () => {
    expect(parseApplicationPage({ items: [] }).nextPage).toBeNull()
  })

  it('parses a detail with optional lifetimes', () => {
    const detail = parseApplicationDetail({
      ...fixture.plaintext.items[0],
      direct_access_grants_enabled: false,
      require_pkce: true,
      token_exchange_enabled: false,
      consent_required: false,
      oauth_device_code_grant_enabled: false,
      backchannel_logout_session_required: false,
      redirect_uris: [{ id: 'r1', value: 'https://app.example.com/callback', enabled: true }],
      post_logout_redirect_uris: [],
      web_origins: [],
      access_token_lifetime: 300,
      updated_at: '2026-10-24T10:00:00Z',
    })
    expect(detail.redirectUris).toEqual([
      { id: 'r1', value: 'https://app.example.com/callback', enabled: true },
    ])
    expect(detail.accessTokenLifetime).toBe(300)
    expect(detail.refreshTokenLifetime).toBeNull()
  })

  it('refuses malformed payloads', () => {
    expect(() => parseApplicationPage({ items: [{ id: 1 }] })).toThrow()
    expect(() => parseApplicationPage('x')).toThrow()
    expect(() => parseApplicationDetail({ ...fixture.plaintext.items[0] })).toThrow()
    expect(() => parseJson('{')).toThrow()
  })

  it('parses the admin access without keeping unknown fields', () => {
    expect(parseAdminAccess({ client_id: 'a', client_secret: 'b', extra: 1 })).toEqual({
      clientId: 'a',
      clientSecret: 'b',
    })
  })
})

describe('applications', () => {
  const base = { serviceAccountEnabled: false, publicClient: false, clientType: 'confidential' }
  it('derives the type from the client flags', () => {
    expect(applicationType({ ...base, serviceAccountEnabled: true })).toBe('Machine to machine')
    expect(applicationType({ ...base, clientType: 'public', publicClient: true })).toBe(
      'Single-page app'
    )
    expect(applicationType({ ...base, clientType: 'public' })).toBe('Mobile or desktop')
    expect(applicationType(base)).toBe('Server-rendered web app')
  })

  it('fills neutral defaults for what the API does not report', () => {
    const [item] = parseApplicationPage(fixture.plaintext).items
    expect(toApplication(item)).toMatchObject({
      type: 'Machine to machine',
      lastUsed: '—',
      usage: '—',
      usageUnit: 'tokens',
      redirectUris: [],
    })
  })

  it('counts a lower bound while more pages exist', () => {
    expect(pagedTotal(1, 10, 10, true)).toBe(11)
    expect(pagedTotal(1, 10, 3, true)).toBe(11)
    expect(pagedTotal(3, 10, 4, false)).toBe(24)
  })
})

const policy = (patch: Partial<Schemas.AgentPolicy> = {}): Schemas.AgentPolicy => ({
  id: 'p1',
  name: 'n',
  enabled: true,
  cedar: 'forbid(principal, action, resource);',
  created_at: '2026-12-01T00:00:00Z',
  updated_at: '2026-12-01T00:00:00Z',
  phase: 'Applied',
  rule: null,
  ...patch,
})

describe('policies', () => {
  it('rebuilds the sentence from the opaque rule', () => {
    const entry = toPolicy(
      policy({
        rule: { effect: 'permit', match: { agent: 'support-bot', tools: ['users.read'] } },
      })
    )
    expect(entry.effect).toBe('permit')
    expect(entry.match).toEqual({ agent: 'support-bot', tools: ['users.read'] })
    expect(entry.segments[0]).toEqual({ text: 'support-bot', kind: 'strong' })
  })

  it('falls back to the Cedar sentence and its first token without a rule', () => {
    const entry = toPolicy(policy())
    expect(entry.effect).toBe('forbid')
    expect(entry.match).toEqual({ agent: '', tools: [] })
    expect(entry.segments).toEqual([{ text: 'forbid(principal, action, resource);', kind: 'code' }])
  })

  it('describes the phase in the note', () => {
    expect(policyNote({ phase: 'Applied' })).toBe('Applied')
    expect(policyNote({ phase: 'Pending' })).toBe('Applying')
    expect(policyNote({ phase: 'Invalid', message: 'bad cedar' })).toBe('Invalid: bad cedar')
    expect(hasPendingPolicy([policy({ phase: 'Pending' })])).toBe(true)
    expect(hasPendingPolicy([policy()])).toBe(false)
  })

  it('builds the request from the builder model', () => {
    const match = { agent: 'support-bot', tools: ['users.read'], weekdayHours: true }
    const request = toPolicyRequest('permit', match, 'n')
    expect(request).toMatchObject({ name: 'n', enabled: true, description: null })
    expect(request.cedar.startsWith('permit(')).toBe(true)
    expect(request.rule).toEqual({ effect: 'permit', match })
    expect(policyName('forbid', { agent: '*', tools: ['users.delete'] }, 'ab12cd')).toBe(
      'forbid-any-users.delete-ab12cd'
    )
  })
})

const view = (patch: Partial<Schemas.WebhookView> = {}): Schemas.WebhookView => ({
  id: 'w1',
  created_at: '2026-12-01T00:00:00Z',
  updated_at: '2026-12-01T00:00:00Z',
  deployment_id: 'd1',
  endpoint: 'https://example.com/hook',
  events: ['user.created'],
  headers: ['X-Api-Key'],
  name: 'CRM',
  realm: 'master',
  state: { phase: 'Active', ferriskey_id: 'f1' },
  requests: [],
  ...patch,
})

describe('webhooks', () => {
  it('maps a view to an endpoint', () => {
    const endpoint = toEndpoint(view({ secret_version: 2 }))
    expect(endpoint).toMatchObject({
      url: 'https://example.com/hook',
      broken: false,
      phase: 'Active',
      secretVersion: 2,
      headers: [{ name: 'X-Api-Key', value: '' }],
    })
  })

  it('marks Failed as broken with its reason and Pending as applying', () => {
    const failed = toEndpoint(view({ state: { phase: 'Failed', reason: 'dns' } }))
    expect(failed).toMatchObject({ broken: true, reason: 'dns' })
    expect(endpointHealth(failed, [])).toEqual({ tone: 'er', label: 'Failed' })
    const pending = toEndpoint(view({ state: { phase: 'Pending' } }))
    expect(endpointHealth(pending, [])).toEqual({ tone: 'wa', label: 'Applying' })
    expect(hasPendingWebhook([view({ state: { phase: 'Pending' } })])).toBe(true)
    expect(hasPendingWebhook([view()])).toBe(false)
  })

  it('keeps only the webhooks of the realm', () => {
    expect(endpointsOfRealm([view(), view({ id: 'w2', realm: 'other' })], 'master')).toHaveLength(1)
  })

  it('builds the request, falling back to the host and omitting blank header values', () => {
    const body = toWebhookRequest(
      {
        name: ' ',
        url: ' https://example.com/hook ',
        desc: '',
        events: ['user.created'],
        headers: [
          { name: 'X-Api-Key', value: '' },
          { name: 'X-New', value: 'v' },
        ],
      },
      'master'
    )
    expect(body).toEqual({
      realm: 'master',
      name: 'example.com/hook',
      description: null,
      endpoint: 'https://example.com/hook',
      events: ['user.created'],
      headers: [{ name: 'X-Api-Key' }, { name: 'X-New', value: 'v' }],
    })
  })

  it('follows requests and secret rotation', () => {
    const request = (phase: 'pending' | 'done' | 'failed') => ({
      id: 'r1',
      webhook_id: 'w1',
      kind: 'rotate_secret' as const,
      phase,
      message: phase === 'failed' ? 'boom' : null,
      created_at: '',
      updated_at: '',
    })
    expect(requestOutcome(view(), 'r1').outcome).toBe('missing')
    expect(requestOutcome(view({ requests: [request('failed')] }), 'r1')).toEqual({
      outcome: 'failed',
      message: 'boom',
    })
    const done = view({ requests: [request('done')], secret_version: 2 })
    expect(secretRotated(done, 'r1', 1)).toBe(true)
    expect(secretRotated(done, 'r1', 2)).toBe(false)
    expect(
      secretRotated(view({ requests: [request('pending')], secret_version: 2 }), 'r1', 1)
    ).toBe(false)
  })
})

const delivery = (patch: Partial<Schemas.WebhookDelivery> = {}): Schemas.WebhookDelivery => ({
  attempt_count: 2,
  created_at: '2026-12-03T10:00:00Z',
  updated_at: '2026-12-03T10:05:00Z',
  delivery_id: 'evt-abc',
  event: 'user.created',
  status: 'failed',
  webhook_id: 'w1',
  last_status_code: 500,
  last_error: 'HTTP 500',
  ...patch,
})

describe('deliveries and decisions', () => {
  it('maps the four API statuses to the three UI ones', () => {
    expect(deliveryStatus('succeeded')).toBe('ok')
    expect(deliveryStatus('failed')).toBe('er')
    expect(deliveryStatus('pending')).toBe('wa')
    expect(deliveryStatus('delivering')).toBe('wa')
  })

  it('maps a delivery with neutral defaults and a null code to zero', () => {
    expect(toDelivery(delivery())).toMatchObject({
      id: 'evt-abc',
      endpointId: 'w1',
      status: 'er',
      code: 500,
      attempts: 2,
      at: Date.parse('2026-12-03T10:00:00Z'),
    })
    expect(toDelivery(delivery({ last_status_code: null })).code).toBe(0)
  })

  it('lists deliveries newest first', () => {
    const older = toDelivery(delivery({ delivery_id: 'a', created_at: '2026-12-01T00:00:00Z' }))
    const newer = toDelivery(delivery({ delivery_id: 'b', created_at: '2026-12-02T00:00:00Z' }))
    expect(sortDeliveries([older, newer]).map((d) => d.id)).toEqual(['b', 'a'])
  })

  const decision = (patch: Partial<Schemas.AgentDecision>): Schemas.AgentDecision => ({
    agent: 'support-bot',
    decision: 'allow',
    delegated: false,
    deployment_id: 'd1',
    kind: 'tool',
    method: 'tools/call',
    policies: ['p2'],
    request_id: 'req-1',
    server: 's',
    subject_id: 'u',
    subject_type: 'agent',
    time: '2026-12-03T09:38:00Z',
    tool: 'users.read',
    ...patch,
  })

  it('labels decisions with the policy index or the reason', () => {
    const policies = [{ id: 'p1' }, { id: 'p2' }]
    const now = Date.parse('2026-12-03T12:00:00Z')
    expect(toDecisionRow(decision({}), policies, now)).toMatchObject({
      tone: 'ok',
      label: 'Allowed by #2',
      tool: 'users.read',
    })
    expect(
      toDecisionRow(decision({ decision: 'deny', reason: 'outside hours' }), policies, now)
    ).toMatchObject({ tone: 'er', label: 'Refused by #2', reason: 'outside hours' })
    expect(
      toDecisionRow(decision({ decision: 'deny', policies: ['p1'] }), policies, now).label
    ).toBe('Refused by #1')
    expect(toDecisionRow(decision({ policies: [] }), policies, now).label).toBe('Allowed')
  })
})
