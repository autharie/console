import { describe, expect, it } from 'vitest'

import type { Schemas } from '@/api/api.client'

import { dataPlaneName, toCreateRequest, toMessage, toThread, toTicket } from './ticket'

const view: Schemas.TicketView = {
  id: 't1',
  reference: 'SUP-1',
  scope: 'deployment',
  category: 'signin',
  severity: 'blocked',
  subject: 'Login fails',
  status: 'wait',
  requester_name: 'Ada',
  created_at: '2026-12-01T10:00:00Z',
  updated_at: '2026-12-01T11:00:00Z',
  context: { a: 1 },
  hints: [{ ref: 'banner' }],
  deployment_id: 'd1',
}

const names = { orgId: 'o1', orgName: 'Acme', deploymentName: 'prod' }

describe('toTicket', () => {
  it('maps a deployment ticket', () => {
    expect(toTicket(view, names)).toEqual({
      id: 't1',
      reference: 'SUP-1',
      orgId: 'o1',
      orgName: 'Acme',
      type: 'dep',
      deploymentId: 'd1',
      deploymentName: 'prod',
      category: 'signin',
      severity: 'blocked',
      subject: 'Login fails',
      status: 'wait',
      createdAt: Date.parse('2026-12-01T10:00:00Z'),
      updatedAt: Date.parse('2026-12-01T11:00:00Z'),
      requester: 'Ada',
      context: { a: 1 },
      hints: { ref: 'banner' },
      messages: [],
    })
  })

  it('maps an organisation ticket and falls back on unknown values', () => {
    const ticket = toTicket(
      {
        ...view,
        scope: 'organisation',
        severity: 'weird',
        status: 'odd',
        deployment_id: null,
        hints: [],
      },
      { orgId: 'o1', orgName: 'Acme' }
    )
    expect(ticket.type).toBe('org')
    expect(ticket.severity).toBe('question')
    expect(ticket.status).toBe('open')
    expect(ticket.deploymentId).toBeUndefined()
    expect(ticket.hints).toEqual({})
  })

  it('falls back on the application then the deployment id for the name', () => {
    expect(
      toTicket({ ...view, application: 'app' }, { orgId: 'o1', orgName: 'A' }).deploymentName
    ).toBe('app')
    expect(toTicket(view, { orgId: 'o1', orgName: 'A' }).deploymentName).toBe('d1')
  })
})

describe('toMessage', () => {
  const base: Schemas.MessageView = {
    id: 'm1',
    author_kind: 'customer',
    author_name: 'Ada',
    body: 'Hello',
    created_at: '2026-12-01T10:00:00Z',
    triage: null,
  }

  it('maps author kinds', () => {
    expect(toMessage(base).who).toBe('you')
    expect(toMessage({ ...base, author_kind: 'support' }).who).toBe('sup')
    expect(toMessage({ ...base, author_kind: 'agent' }).who).toBe('agent')
    expect(toMessage({ ...base, author_kind: 'other' }).who).toBe('sup')
  })

  it('maps text, name and time', () => {
    expect(toMessage(base)).toMatchObject({
      id: 'm1',
      name: 'Ada',
      text: 'Hello',
      at: Date.parse('2026-12-01T10:00:00Z'),
      triage: undefined,
    })
  })

  it('keeps a well formed triage and drops a malformed one', () => {
    const triage = { cause: 'x', conf: 80, ev: ['a'], steps: ['b'], route: 'r' }
    expect(toMessage({ ...base, triage }).triage).toEqual(triage)
    expect(toMessage({ ...base, triage: { cause: 1 } }).triage).toBeUndefined()
    expect(
      toMessage({ ...base, triage: { cause: 'x', ev: [1], steps: [] } }).triage
    ).toBeUndefined()
  })

  it('defaults optional triage parts', () => {
    expect(toMessage({ ...base, triage: { cause: 'x' } }).triage).toEqual({
      cause: 'x',
      conf: null,
      ev: [],
      steps: [],
    })
  })
})

describe('toThread', () => {
  it('attaches the messages to the ticket', () => {
    const thread = toThread(
      {
        ticket: view,
        messages: [
          {
            id: 'm1',
            author_kind: 'customer',
            author_name: 'Ada',
            body: 'Hi',
            created_at: '2026-12-01T10:00:00Z',
          },
        ],
      },
      names
    )
    expect(thread.messages).toHaveLength(1)
    expect(thread.id).toBe('t1')
  })
})

describe('toCreateRequest', () => {
  it('builds a deployment request', () => {
    expect(
      toCreateRequest({
        orgId: 'o1',
        orgName: 'Acme',
        type: 'dep',
        deploymentId: 'd1',
        deploymentName: 'prod',
        category: 'signin',
        severity: 'blocked',
        subject: '  Login  ',
        body: '  Fails  ',
        hints: { ref: 'banner' },
      })
    ).toEqual({
      scope: 'deployment',
      category: 'signin',
      severity: 'blocked',
      subject: 'Login',
      description: 'Fails',
      context: {},
      hints: [{ ref: 'banner' }],
      deployment_id: 'd1',
    })
  })

  it('forces a question on an organisation request', () => {
    const request = toCreateRequest({
      orgId: 'o1',
      orgName: 'Acme',
      type: 'org',
      category: 'billing',
      severity: 'blocked',
      subject: 's',
      body: 'bbbbbbbbbbbb',
      hints: {},
    })
    expect(request).toMatchObject({ scope: 'organisation', severity: 'question', hints: [] })
    expect(request.deployment_id).toBeUndefined()
  })
})

describe('dataPlaneName', () => {
  it('reads the data plane id when present', () => {
    expect(dataPlaneName({ data_plane: { id: 'fr-par' } })).toBe('fr-par')
  })

  it('returns undefined for missing or malformed values', () => {
    expect(dataPlaneName({})).toBeUndefined()
    expect(dataPlaneName({ data_plane: 'x' })).toBeUndefined()
    expect(dataPlaneName({ data_plane: { id: 3 } })).toBeUndefined()
  })
})
