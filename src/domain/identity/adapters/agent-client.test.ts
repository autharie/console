import { describe, expect, it } from 'vitest'

import type { Schemas } from '@/api/api.client'

import {
  accessStatus,
  clientActions,
  clientMatches,
  clientName,
  clientRow,
  dateLabel,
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
    expect(accessStatus('pending')).toEqual({ tone: 'wa', label: 'Waiting for approval' })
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
    expect(kindLabel('delegated')).toBe('Acts for a person')
    expect(kindLabel('autonomous')).toBe('Runs on its own')
    expect(sourceLabel('metadata_document')).toBe('Registered from a metadata document')
    expect(sourceLabel('autharie')).toBe('Created here')
    expect(sourceLabel('dynamic')).toBe('Registered itself (dynamic registration)')
    expect(sourceLabel('seen')).toBe('Unknown, seen calling')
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
      named: false,
      access: 'pending',
      autonomous: true,
      kind: 'Runs on its own',
      kindHelp: 'A job or a backend. It signs in with its own secret.',
      source: 'Registered itself (dynamic registration)',
      status: { tone: 'wa', label: 'Waiting for approval' },
      firstSeen: '—',
      lastSeen: '1 h ago',
      actions: ['approve', 'block', 'rotate', 'delete'],
    })
  })

  it('formats the first seen date', () => {
    expect(dateLabel('2026-10-14T09:00:00Z')).toBe('Oct 14, 2026')
    expect(dateLabel(null)).toBe('—')
    expect(dateLabel('nope')).toBe('—')
  })

  it('matches an agent by client id or by name', () => {
    const row = { id: 'mcp_7f3a', name: 'support-bot' }
    expect(clientMatches(row, 'mcp_7f3a')).toBe(true)
    expect(clientMatches(row, 'support-bot')).toBe(true)
    expect(clientMatches(row, 'billing-agent')).toBe(false)
  })
})
