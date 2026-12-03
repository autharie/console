import { describe, expect, it } from 'vitest'

import type { Schemas } from '@/api/api.client'

import { actorName, auditCsv, auditFilename, filterAudit, targetName, toAuditEvents } from './audit'

const members = new Map([['u1', 'Léa Martin']])
const deployments = new Map([['d1', 'acme-prod']])
const NOW = Date.parse('2026-12-02T10:00:00Z')

const entry = (patch: Partial<Schemas.AuditEntry>): Schemas.AuditEntry => ({
  id: 'b3a1c5d0-1f2e-4a6b-8c70-9d0e1f2a3b01',
  organisation_id: 'o',
  action: 'deployment.upgrade.approved',
  actor: 'System',
  recorded_at: '2026-12-02T09:41:00Z',
  target: { kind: 'Deployment', id: 'd1' },
  ...patch,
})

describe('audit adapter', () => {
  it('names actors', () => {
    expect(actorName({ User: { user_id: 'u1' } }, members)).toBe('Léa Martin')
    expect(actorName({ User: { user_id: 'gone' } }, members)).toBe('Unknown member')
    expect(actorName('System', members)).toBe('Autharie')
    expect(actorName({ Api: { client_id: 'ci' } }, members)).toBe('API client ci')
  })

  it('names targets by deployment name or kind and short id', () => {
    expect(targetName({ kind: 'Deployment', id: 'd1' }, deployments)).toBe('acme-prod')
    expect(targetName({ kind: 'Deployment', id: 'abcdef1234' }, deployments)).toBe(
      'Deployment abcdef12'
    )
    expect(targetName({ kind: 'Organisation', id: '12345678-aaaa' }, deployments)).toBe(
      'Organisation 12345678'
    )
    expect(targetName({ kind: { Custom: 'Plan' }, id: '99999999xx' }, deployments)).toBe(
      'Plan 99999999'
    )
  })

  it('maps an entry with time, age and empty source', () => {
    const [event] = toAuditEvents(
      [entry({ recorded_at: '2026-11-29T09:41:00Z', change: { before: 1, after: 2 } })],
      { members, deployments },
      NOW
    )
    expect(event).toMatchObject({
      time: 'Nov 29 09:41',
      actor: 'Autharie',
      target: 'acme-prod',
      source: '—',
      ageDays: 3,
      change: { before: 1, after: 2 },
    })
    expect(event.ref.startsWith('evt_')).toBe(true)
  })

  it('filters by actor, deployment and age', () => {
    const events = toAuditEvents(
      [
        entry({ id: 'a' }),
        entry({ id: 'b', actor: { User: { user_id: 'u1' } } }),
        entry({ id: 'c', recorded_at: '2026-11-01T00:00:00Z' }),
        entry({ id: 'd', target: { kind: 'Organisation', id: 'o1234567' } }),
      ],
      { members, deployments },
      NOW
    )
    const base = { allActors: 'All', allDeployments: 'All', days: 7 }
    const filter = (f: { actor: string; deployment: string; days?: number }) =>
      filterAudit(events, { ...base, ...f }).map((e) => e.id)
    expect(filter({ actor: 'All', deployment: 'All' })).toEqual(['a', 'b', 'd'])
    expect(filter({ actor: 'Léa Martin', deployment: 'All' })).toEqual(['b'])
    expect(filter({ actor: 'All', deployment: 'acme-prod', days: 90 })).toEqual(['a', 'b', 'c'])
  })

  it('builds a csv with escaping and a month filename', () => {
    const [event] = toAuditEvents(
      [entry({ change: { before: 'a,b', after: null } })],
      { members, deployments },
      NOW
    )
    const csv = auditCsv([event])
    expect(csv.split('\n')[0]).toBe('time,actor,action,target,change')
    expect(csv).toContain('"{""before"":""a,b"",""after"":null}"')
    expect(auditFilename(new Date('2026-12-02T10:00:00Z'))).toBe('audit-2026-12.csv')
  })
})
