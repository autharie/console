import { describe, expect, it } from 'vitest'

import type { PolicyEntry } from '../types'
import { evaluateCall, policySegments } from './policy'

const phrase = (name: string) => ({ get_user: 'see a user', list_users: 'list users' })[name]

const entry = (patch: Partial<PolicyEntry>): PolicyEntry => ({
  id: 'p',
  effect: 'permit',
  segments: [],
  match: { agent: 'support-bot', tools: ['get_user'] },
  note: '',
  ...patch,
})

describe('policy sentence', () => {
  it('reads as plain words when every tool has a phrase', () => {
    const text = policySegments(
      'permit',
      { agent: 'mcp_1', tools: ['get_user', 'list_users'], weekdayHours: true },
      { tool: phrase, agent: () => 'support-bot' }
    )
    expect(text.map((s) => s.text).join('')).toBe(
      'support-bot can see a user and list users, Mon to Fri, 08:00 to 19:00'
    )
    expect(text[2]).toEqual({ text: 'see a user', kind: 'tool', title: 'get_user' })
  })

  it('falls back to tool names when one tool has no phrase', () => {
    const text = policySegments(
      'forbid',
      { agent: '*', tools: ['get_user', 'drop_db'] },
      { tool: phrase }
    )
    expect(text.map((s) => s.text).join('')).toBe('No agent can call get_user and drop_db')
    expect(text.every((s) => s.kind !== 'tool')).toBe(true)
  })

  it('says cannot for a named agent under a forbid', () => {
    const text = policySegments('forbid', { agent: 'bot', tools: ['get_user'] }, { tool: phrase })
    expect(text.map((s) => s.text).join('')).toBe('bot cannot see a user')
  })
})

describe('evaluate a call', () => {
  const sim = { agent: 'support-bot', tool: 'get_user', when: 'wk' as const }

  it('lets a deny win', () => {
    const policies = [
      entry({}),
      entry({ id: 'f', effect: 'forbid', match: { agent: '*', tools: ['get_user'] } }),
    ]
    expect(evaluateCall(policies, sim)).toEqual({
      allowed: false,
      by: 1,
      why: 'Refused by policy #2.',
    })
  })

  it('explains a time window', () => {
    const policies = [
      entry({ match: { agent: 'support-bot', tools: ['get_user'], weekdayHours: true } }),
    ]
    expect(evaluateCall(policies, sim).why).toBe(
      'Allowed by policy #1, Mon to Fri, 08:00 to 19:00.'
    )
    expect(evaluateCall(policies, { ...sim, when: 'we' })).toMatchObject({ allowed: false, by: 0 })
  })

  it('refuses what no policy allows', () => {
    expect(evaluateCall([], sim)).toEqual({ allowed: false, why: 'No policy allows it yet.' })
  })
})
