import { describe, expect, it } from 'vitest'

import type { Schemas } from '@/api/api.client'

import { accessChange, accessStatusLines, realmOptions, realmToSend } from './agent-access'

const view = (patch: Partial<Schemas.AgentsView> = {}): Schemas.AgentsView => ({
  enabled: true,
  realm: 'master',
  organisation_mcp_enabled: true,
  ...patch,
})

const status = (patch: Partial<Schemas.AgentStatus> = {}): Schemas.AgentStatus => ({
  phase: 'Ready',
  gateway_client_ready: true,
  updated_at: '2026-12-04T10:00:00Z',
  ...patch,
})

describe('agent access status', () => {
  it('has no line without a status', () => {
    expect(accessStatusLines(view())).toEqual([])
    expect(accessStatusLines(view({ status: null }))).toEqual([])
  })

  it('has no line while agents are off', () => {
    expect(accessStatusLines(view({ enabled: false, status: status() }))).toEqual([])
  })

  it('labels each phase', () => {
    expect(accessStatusLines(view({ status: status({ phase: 'Ready' }) }))).toEqual(['Ready'])
    expect(accessStatusLines(view({ status: status({ phase: 'Applying' }) }))).toEqual([
      'Applying the change',
    ])
    expect(accessStatusLines(view({ status: status({ phase: 'Failed' }) }))).toEqual(['Failed'])
  })

  it('warns when the gateway client is not ready', () => {
    expect(accessStatusLines(view({ status: status({ gateway_client_ready: false }) }))).toEqual([
      'Ready',
      'The gateway client is not ready yet; creating agents may fail until it is.',
    ])
  })

  it('appends the message when present and not blank', () => {
    expect(accessStatusLines(view({ status: status({ message: 'quota hit' }) }))).toEqual([
      'Ready',
      'quota hit',
    ])
    expect(accessStatusLines(view({ status: status({ message: '  ' }) }))).toEqual(['Ready'])
    expect(accessStatusLines(view({ status: status({ message: null }) }))).toEqual(['Ready'])
  })
})

describe('agent access realm', () => {
  it('prefers the current realm, then the page realm, then master', () => {
    expect(realmToSend('acme', 'other')).toBe('acme')
    expect(realmToSend('', 'other')).toBe('other')
    expect(realmToSend(undefined, 'other')).toBe('other')
    expect(realmToSend(undefined, undefined)).toBe('master')
    expect(realmToSend('', '')).toBe('master')
  })

  it('lists the deployment realms and keeps the current one selectable', () => {
    expect(realmOptions(['a', 'b'], 'a')).toEqual([
      ['a', 'a'],
      ['b', 'b'],
    ])
    expect(realmOptions(['a'], 'gone')).toEqual([
      ['gone', 'gone'],
      ['a', 'a'],
    ])
    expect(realmOptions(['a', 'a'], '')).toEqual([['a', 'a']])
  })
})

describe('agent access change', () => {
  it('turns on with the resolved realm', () => {
    expect(accessChange({ realm: 'x' }, true, 'p')).toEqual({
      enabled: true,
      realm: 'x',
    })
    expect(accessChange({ realm: '' }, true, 'p')).toEqual({
      enabled: true,
      realm: 'p',
    })
  })

  it('turns off keeping the realm', () => {
    expect(accessChange({ realm: 'x' }, false, 'p')).toEqual({
      enabled: false,
      realm: 'x',
    })
  })
})
