import { describe, expect, it } from 'vitest'

import { mcpChange, mcpDisabled, mcpToggleStep } from './mcp'

describe('mcpChange', () => {
  it('sends only mcp_enabled', () => {
    expect(mcpChange(true)).toEqual({ mcp_enabled: true })
    expect(Object.keys(mcpChange(false))).toEqual(['mcp_enabled'])
  })
})

describe('mcpToggleStep', () => {
  it('applies turning on directly', () => {
    expect(mcpToggleStep(true)).toBe('apply')
  })

  it('confirms turning off', () => {
    expect(mcpToggleStep(false)).toBe('confirm')
  })
})

describe('mcpDisabled', () => {
  it('disables without the right', () => {
    expect(mcpDisabled({ allowed: false, saving: false, ready: true })).toBe(true)
  })

  it('disables while saving or not loaded', () => {
    expect(mcpDisabled({ allowed: true, saving: true, ready: true })).toBe(true)
    expect(mcpDisabled({ allowed: true, saving: false, ready: false })).toBe(true)
  })

  it('is enabled with the right', () => {
    expect(mcpDisabled({ allowed: true, saving: false, ready: true })).toBe(false)
  })
})
