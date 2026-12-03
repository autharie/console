import { describe, expect, it } from 'vitest'

import type { Schemas } from '@/api/api.client'

import { activityOf, actorName, agoText, changeText, versionHistoryOf } from './audit'

const entry = (over: Partial<Schemas.AuditEntry>): Schemas.AuditEntry => ({
  id: 'e1',
  action: 'deployment.upgraded',
  actor: { User: { user_id: 'u1' } },
  organisation_id: 'o',
  recorded_at: '2026-12-02T08:00:00Z',
  target: { kind: 'Deployment', id: 'dep' },
  change: { before: '26.0.1', after: '26.0.2' },
  ...over,
})

const lookup = (id: string) => (id === 'u1' ? 'Léa M.' : undefined)
const now = Date.parse('2026-12-02T10:00:00Z')

describe('audit', () => {
  it('names actors', () => {
    expect(actorName('System', lookup)).toBe('Automatic')
    expect(actorName({ User: { user_id: 'u1' } }, lookup)).toBe('Léa M.')
    expect(actorName({ User: { user_id: 'zz' } }, lookup)).toBe('A member')
    expect(actorName({ Api: { client_id: 'c' } }, lookup)).toBe('API client')
  })

  it('reads a version change', () => {
    expect(changeText(entry({}))).toBe('26.0.1 → 26.0.2')
    expect(
      changeText(entry({ change: { before: { version: '1' }, after: { version: '2' } } }))
    ).toBe('1 → 2')
    expect(
      changeText(entry({ action: 'deployment.maintenance_window.updated', change: null }))
    ).toBe('Maintenance window updated')
  })

  it('keeps only this deployment and builds activity items', () => {
    const items = activityOf(
      [
        entry({}),
        entry({ id: 'e2', target: { kind: 'Deployment', id: 'other' } }),
        entry({ id: 'e3', target: { kind: 'Organisation', id: 'dep' } }),
        entry({
          id: 'e4',
          action: 'deployment.network_access.updated',
          change: null,
          actor: 'System',
        }),
      ],
      'dep',
      lookup,
      now
    )
    expect(items).toEqual([
      { icon: 'up', name: 'Upgraded', sub: 'Léa M. · 26.0.1 → 26.0.2', time: '2 hours ago' },
      { icon: 'sliders', name: 'Network access changed', sub: 'Automatic', time: '2 hours ago' },
    ])
  })

  it('limits activity to five items', () => {
    const many = Array.from({ length: 9 }, (_, i) => entry({ id: `e${i}` }))
    expect(activityOf(many, 'dep', lookup, now)).toHaveLength(5)
  })

  it('lists upgrades as the version history', () => {
    const history = versionHistoryOf(
      [entry({}), entry({ id: 'e2', action: 'deployment.renamed', change: null })],
      'dep',
      lookup
    )
    expect(history).toEqual([
      { id: 'e1', date: 'Dec 2, 09:00', change: '26.0.1 → 26.0.2', by: 'Léa M.' },
    ])
  })

  it('writes relative times', () => {
    expect(agoText('2026-12-02T09:59:50Z', now)).toBe('Just now')
    expect(agoText('2026-12-02T09:30:00Z', now)).toBe('30 min ago')
    expect(agoText('2026-11-24T10:00:00Z', now)).toBe('Nov 24')
  })
})
