import { describe, expect, it } from 'vitest'

import type { Schemas } from '@/api/api.client'

import {
  accessStatus,
  clientActions,
  clientName,
  clientRow,
  kindLabel,
  lastSeenLabel,
  sourceLabel,
} from './agent-client'

const client = (patch: Partial<Schemas.AgentClient> = {}): Schemas.AgentClient => ({
  client_id: 'c-1',
  kind: 'delegated',
  source: 'dynamic',
  access: 'approved',
  ...patch,
})

describe('agent client access', () => {
  it('maps each access state to a tone and label', () => {
    expect(accessStatus('approved')).toEqual({ tone: 'ok', label: 'Approved' })
    expect(accessStatus('pending')).toEqual({ tone: 'wa', label: 'Pending approval' })
    expect(accessStatus('blocked')).toEqual({ tone: 'er', label: 'Blocked' })
  })

  it('never labels a pending agent as connected', () => {
    expect(accessStatus('pending').label.toLowerCase()).not.toContain('connected')
    expect(accessStatus('pending').tone).not.toBe('ok')
  })
})

describe('agent client actions', () => {
  it('offers approve and block on a pending row', () => {
    expect(clientActions(client({ access: 'pending' }))).toEqual(['approve', 'block', 'delete'])
  })

  it('offers block on an approved row', () => {
    expect(clientActions(client({ access: 'approved' }))).toEqual(['block', 'delete'])
  })

  it('offers unblock on a blocked row', () => {
    expect(clientActions(client({ access: 'blocked' }))).toEqual(['unblock', 'delete'])
  })

  it('offers rotate only on autonomous rows', () => {
    expect(clientActions(client({ kind: 'autonomous' }))).toEqual(['block', 'rotate', 'delete'])
    expect(clientActions(client({ kind: 'delegated' }))).not.toContain('rotate')
  })

  it('always offers delete', () => {
    for (const access of ['approved', 'pending', 'blocked'] as const) {
      expect(clientActions(client({ access }))).toContain('delete')
    }
  })
})

describe('agent client display', () => {
  it('falls back to the client id when the name is missing or blank', () => {
    expect(clientName(client({ name: 'support-bot' }))).toBe('support-bot')
    expect(clientName(client({ name: null }))).toBe('c-1')
    expect(clientName(client({ name: '  ' }))).toBe('c-1')
    expect(clientName(client())).toBe('c-1')
  })

  it('labels kind and source', () => {
    expect(kindLabel('delegated')).toBe('Delegated')
    expect(kindLabel('autonomous')).toBe('Autonomous')
    expect(sourceLabel('metadata_document')).toBe('Metadata document')
    expect(sourceLabel('autharie')).toBe('Autharie')
    expect(sourceLabel('dynamic')).toBe('Dynamic registration')
    expect(sourceLabel('seen')).toBe('Seen')
  })

  it('formats last seen against an injected now', () => {
    const now = Date.parse('2026-12-04T12:00:00Z')
    expect(lastSeenLabel(null, now)).toBe('Never')
    expect(lastSeenLabel(undefined, now)).toBe('Never')
    expect(lastSeenLabel('nope', now)).toBe('—')
    expect(lastSeenLabel('2026-12-04T11:59:40Z', now)).toBe('Just now')
    expect(lastSeenLabel('2026-12-04T11:30:00Z', now)).toBe('30 min ago')
    expect(lastSeenLabel('2026-12-04T09:00:00Z', now)).toBe('3 h ago')
    expect(lastSeenLabel('2026-12-01T12:00:00Z', now)).toBe('3 d ago')
    expect(lastSeenLabel('2026-12-04T12:05:00Z', now)).toBe('Just now')
  })

  it('builds a row view', () => {
    const now = Date.parse('2026-12-04T12:00:00Z')
    expect(
      clientRow(
        client({ kind: 'autonomous', access: 'pending', last_seen_at: '2026-12-04T11:00:00Z' }),
        now
      )
    ).toEqual({
      id: 'c-1',
      name: 'c-1',
      kind: 'Autonomous',
      source: 'Dynamic registration',
      status: { tone: 'wa', label: 'Pending approval' },
      lastSeen: '1 h ago',
      actions: ['approve', 'block', 'rotate', 'delete'],
    })
  })
})
