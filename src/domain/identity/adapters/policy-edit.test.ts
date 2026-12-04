import { describe, expect, it } from 'vitest'

import type { Schemas } from '@/api/api.client'

import { cedarOf } from '../lib/policy'
import { canEditPolicy, policyFormOf, updateBody } from './policy-edit'

const stored = (patch: Partial<Schemas.AgentPolicy> = {}): Schemas.AgentPolicy => ({
  id: 'p1',
  name: 'permit-support-bot-users.read-ab12cd',
  enabled: false,
  cedar: 'permit(principal, action, resource);',
  description: 'kept',
  phase: 'Applied',
  created_at: '2026-12-01T10:00:00Z',
  updated_at: '2026-12-01T10:00:00Z',
  rule: {
    effect: 'forbid',
    match: { agent: 'support-bot', tools: ['users.read', 'users.delete'], weekdayHours: true },
  },
  ...patch,
})

describe('canEditPolicy', () => {
  it('accepts a policy written by the builder', () => {
    expect(canEditPolicy(stored())).toBe(true)
  })

  it('refuses a policy without a rule', () => {
    expect(canEditPolicy(stored({ rule: null }))).toBe(false)
    expect(canEditPolicy(stored({ rule: undefined }))).toBe(false)
  })

  it('refuses a rule the form cannot represent', () => {
    expect(canEditPolicy(stored({ rule: { effect: 'permit', match: { agent: 'x' } } }))).toBe(false)
    expect(
      canEditPolicy(stored({ rule: { effect: 'allow', match: { agent: '*', tools: [] } } }))
    ).toBe(false)
    expect(
      canEditPolicy(
        stored({ rule: { effect: 'permit', match: { agent: 'rogue', tools: ['users.read'] } } })
      )
    ).toBe(false)
    expect(
      canEditPolicy(stored({ rule: { effect: 'permit', match: { agent: '*', tools: ['nope'] } } }))
    ).toBe(false)
    expect(
      canEditPolicy(stored({ rule: { effect: 'permit', match: { agent: '*', tools: [] } } }))
    ).toBe(false)
  })
})

describe('policyFormOf', () => {
  it('prefills effect, agent, tools and time window', () => {
    expect(policyFormOf(stored())).toEqual({
      effect: 'forbid',
      agent: 'support-bot',
      tools: ['users.read', 'users.delete'],
      when: 'wk',
    })
  })

  it('reads any time when there is no weekday window', () => {
    const rule = { effect: 'permit', match: { agent: '*', tools: ['users.read'] } }
    expect(policyFormOf(stored({ rule }))?.when).toBe('any')
  })

  it('has no form for a policy outside the builder', () => {
    expect(policyFormOf(stored({ rule: null }))).toBeNull()
  })
})

describe('updateBody', () => {
  const form = {
    effect: 'permit' as const,
    agent: 'billing-agent',
    tools: ['invoices.read'],
    when: 'any' as const,
  }

  it('keeps the name, enabled flag and description', () => {
    const body = updateBody(stored(), form)
    expect(body?.name).toBe('permit-support-bot-users.read-ab12cd')
    expect(body?.enabled).toBe(false)
    expect(body?.description).toBe('kept')
  })

  it('regenerates the cedar and the rule', () => {
    const body = updateBody(stored(), form)
    const match = { agent: 'billing-agent', tools: ['invoices.read'] }
    expect(body?.cedar).toBe(cedarOf('permit', match))
    expect(body?.rule).toEqual({ effect: 'permit', match })
  })

  it('stores the weekday window', () => {
    const body = updateBody(stored(), { ...form, when: 'wk' })
    expect(body?.rule).toEqual({
      effect: 'permit',
      match: { agent: 'billing-agent', tools: ['invoices.read'], weekdayHours: true },
    })
  })

  it('never rewrites a policy outside the builder', () => {
    expect(updateBody(stored({ rule: null }), form)).toBeNull()
  })
})
