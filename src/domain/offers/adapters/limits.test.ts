import { describe, expect, it } from 'vitest'

import { LIMIT_KEYS } from '../types'
import { formatCount, limitInput, noLimits, parseLimit, summarizeLimits, toLimits } from './limits'

describe('limits', () => {
  it('reads absent wire limits as no limit', () => {
    expect(toLimits({ users: 5, webhooks: null })).toEqual({
      ...noLimits(),
      users: 5,
    })
    expect(Object.keys(toLimits({}))).toEqual([...LIMIT_KEYS])
  })

  it('summarises only the limits that are set', () => {
    expect(summarizeLimits({ ...noLimits(), deployments: 1, users: 1000 })).toBe(
      '1 deployment per organisation · 1,000 users'
    )
    expect(summarizeLimits({ ...noLimits(), mcp_servers: 1, policies: 1, webhooks: 0 })).toBe(
      '1 MCP server · 1 policy · 0 webhooks'
    )
    expect(summarizeLimits(noLimits())).toBe('No limits')
  })

  it('formats a single value', () => {
    expect(formatCount(null)).toBe('No limit')
    expect(formatCount(12000)).toBe('12,000')
  })

  it('parses an input: empty is no limit, whole numbers from zero', () => {
    expect(parseLimit('')).toEqual({ ok: true, value: null })
    expect(parseLimit('  ')).toEqual({ ok: true, value: null })
    expect(parseLimit('0')).toEqual({ ok: true, value: 0 })
    expect(parseLimit(' 25 ')).toEqual({ ok: true, value: 25 })
    for (const bad of ['-1', '1.5', 'ten', '1e3', '2147483648']) {
      expect(parseLimit(bad)).toEqual({ ok: false })
    }
  })

  it('fills the input back', () => {
    expect(limitInput(null)).toBe('')
    expect(limitInput(0)).toBe('0')
  })
})
