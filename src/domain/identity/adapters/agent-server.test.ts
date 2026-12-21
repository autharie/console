import { describe, expect, it } from 'vitest'

import type { Schemas } from '@/api/api.client'

import {
  discoveryStatus,
  isPublicHttpsUrl,
  isServerSlug,
  serverRow,
  slugMessage,
  toolCountText,
  urlMessage,
} from './agent-server'

const discovery = (patch: Partial<Schemas.Discovery> = {}): Schemas.Discovery => ({
  discovered_at: '2026-12-01T10:00:00Z',
  dropped: 0,
  phase: 'Ready',
  tools: [],
  ...patch,
})

const tool = (name: string): Schemas.DiscoveredTool => ({
  name,
  destructive: false,
  read_only: true,
})

const server = (patch: Partial<Schemas.CustomerServer> = {}): Schemas.CustomerServer => ({
  id: 's-1',
  slug: 'crm',
  name: 'CRM',
  url: 'https://crm.example.com/mcp',
  enabled: true,
  created_at: '2026-12-01T10:00:00Z',
  updated_at: '2026-12-01T10:00:00Z',
  ...patch,
})

describe('server slug', () => {
  it('accepts a lowercase slug of 2 to 31 characters', () => {
    expect(isServerSlug('crm')).toBe(true)
    expect(isServerSlug('my-server-2')).toBe(true)
    expect(isServerSlug('ab')).toBe(true)
    expect(isServerSlug(`a${'b'.repeat(30)}`)).toBe(true)
  })

  it('rejects a bad shape', () => {
    expect(isServerSlug('a')).toBe(false)
    expect(isServerSlug(`a${'b'.repeat(31)}`)).toBe(false)
    expect(isServerSlug('1crm')).toBe(false)
    expect(isServerSlug('-crm')).toBe(false)
    expect(isServerSlug('Crm')).toBe(false)
    expect(isServerSlug('c_rm')).toBe(false)
    expect(isServerSlug('crm\n')).toBe(false)
  })

  it('rejects the reserved slugs', () => {
    expect(isServerSlug('ferriskey')).toBe(false)
    expect(isServerSlug('autharie')).toBe(false)
  })

  it('explains the failure', () => {
    expect(slugMessage('crm')).toBeUndefined()
    expect(slugMessage('ferriskey')).toMatch(/reserved/i)
    expect(slugMessage('Crm')).toMatch(/lowercase/i)
  })
})

describe('server url', () => {
  it('accepts a public https url', () => {
    expect(isPublicHttpsUrl('https://crm.example.com/mcp')).toBe(true)
    expect(isPublicHttpsUrl('https://crm.example.com:8443/mcp?x=1')).toBe(true)
  })

  it('rejects other schemes', () => {
    expect(isPublicHttpsUrl('http://crm.example.com')).toBe(false)
    expect(isPublicHttpsUrl('ftp://crm.example.com')).toBe(false)
    expect(isPublicHttpsUrl('crm.example.com')).toBe(false)
  })

  it('rejects a user name or password', () => {
    expect(isPublicHttpsUrl('https://bob@crm.example.com')).toBe(false)
    expect(isPublicHttpsUrl('https://bob:secret@crm.example.com')).toBe(false)
    expect(isPublicHttpsUrl('https://:secret@crm.example.com')).toBe(false)
  })

  it('rejects local and private hosts', () => {
    expect(isPublicHttpsUrl('https://localhost/mcp')).toBe(false)
    expect(isPublicHttpsUrl('https://127.0.0.1/mcp')).toBe(false)
    expect(isPublicHttpsUrl('https://10.0.0.4/mcp')).toBe(false)
    expect(isPublicHttpsUrl('https://192.168.1.1/mcp')).toBe(false)
    expect(isPublicHttpsUrl('https://172.16.0.1/mcp')).toBe(false)
    expect(isPublicHttpsUrl('https://169.254.169.254/mcp')).toBe(false)
    expect(isPublicHttpsUrl('https://crm.local/mcp')).toBe(false)
    expect(isPublicHttpsUrl('https://intranet/mcp')).toBe(false)
    expect(isPublicHttpsUrl('https://[::1]/mcp')).toBe(false)
  })

  it('explains the failure', () => {
    expect(urlMessage('https://crm.example.com')).toBeUndefined()
    expect(urlMessage('http://crm.example.com')).toMatch(/https/i)
    expect(urlMessage('https://bob:x@crm.example.com')).toMatch(/user name/i)
  })
})

describe('discovery status', () => {
  it('maps each phase to a tone and label', () => {
    expect(discoveryStatus(discovery({ phase: 'Ready' }))).toEqual({
      tone: 'ok',
      label: 'Connected',
    })
    expect(discoveryStatus(discovery({ phase: 'Unreachable' }))).toEqual({
      tone: 'wa',
      label: 'Not responding',
    })
    expect(discoveryStatus(discovery({ phase: 'Refused' }))).toEqual({
      tone: 'er',
      label: 'Refused the connection',
    })
    expect(discoveryStatus(discovery({ phase: 'Invalid' }))).toEqual({
      tone: 'er',
      label: 'Invalid answer',
    })
  })

  it('shows a neutral state before any discovery', () => {
    expect(discoveryStatus(undefined)).toEqual({ tone: 'neutral', label: 'Tools not loaded' })
    expect(discoveryStatus(null)).toEqual({ tone: 'neutral', label: 'Tools not loaded' })
  })
})

describe('tool count text', () => {
  it('counts tools', () => {
    expect(toolCountText(discovery({ tools: [tool('a')] }))).toBe('1 tool')
    expect(toolCountText(discovery({ tools: [tool('a'), tool('b')] }))).toBe('2 tools')
    expect(toolCountText(discovery())).toBe('No tools')
  })

  it('adds the dropped count', () => {
    expect(toolCountText(discovery({ tools: [tool('a')], dropped: 3 }))).toBe('1 tool · 3 dropped')
  })

  it('is a dash before any discovery', () => {
    expect(toolCountText(undefined)).toBe('—')
    expect(toolCountText(null)).toBe('—')
  })
})

describe('server row', () => {
  it('shapes a discovered server', () => {
    expect(
      serverRow(
        server({
          mcp_url: 'https://gw.example.com/mcp/crm',
          discovery: discovery({
            tools: [tool('a'), { ...tool('b'), description: '  Read one contact.  ' }],
          }),
        }),
        Date.parse('2026-12-01T10:30:00Z')
      )
    ).toEqual({
      id: 's-1',
      slug: 'crm',
      name: 'CRM',
      url: 'https://crm.example.com/mcp',
      enabled: true,
      mcpUrl: 'https://gw.example.com/mcp/crm',
      status: { tone: 'ok', label: 'Connected' },
      tools: '2 tools',
      toolList: [
        { name: 'a', description: undefined },
        { name: 'b', description: 'Read one contact.' },
      ],
      checked: '30 min ago',
      message: undefined,
    })
  })

  it('keeps an undiscovered server without mcp url', () => {
    const row = serverRow(server({ enabled: false, mcp_url: null }))
    expect(row.enabled).toBe(false)
    expect(row.mcpUrl).toBeUndefined()
    expect(row.status.label).toBe('Tools not loaded')
    expect(row.tools).toBe('—')
    expect(row.toolList).toEqual([])
    expect(row.checked).toBeUndefined()
  })

  it('carries the discovery message', () => {
    expect(
      serverRow(server({ discovery: discovery({ phase: 'Refused', message: 'HTTP 403' }) })).message
    ).toBe('HTTP 403')
  })
})
