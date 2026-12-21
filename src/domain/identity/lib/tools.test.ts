import { describe, expect, it } from 'vitest'

import type { ServerRow } from '../adapters/agent-server'
import { allToolNames, phraseLookup, phraseOfDescription, toolGroups } from './tools'

const server = (patch: Partial<ServerRow>): ServerRow => ({
  id: 's1',
  slug: 'crm',
  name: 'CRM',
  url: 'https://crm.example.com/mcp',
  enabled: true,
  mcpUrl: undefined,
  status: { tone: 'ok', label: 'Connected' },
  tools: '1 tool',
  toolList: [],
  checked: undefined,
  message: undefined,
  ...patch,
})

describe('tool phrases', () => {
  it('turns the first short sentence of a description into a phrase', () => {
    expect(phraseOfDescription('Search contacts. Returns one page.')).toBe('search contacts')
    expect(phraseOfDescription('Read one contact')).toBe('read one contact')
  })

  it('gives up on a missing or long description', () => {
    expect(phraseOfDescription(undefined)).toBeUndefined()
    expect(phraseOfDescription('   ')).toBeUndefined()
    expect(phraseOfDescription(`Read ${'very '.repeat(20)}long.`)).toBeUndefined()
  })
})

describe('tool groups', () => {
  it('starts with the built-in FerrisKey tools', () => {
    const [first] = toolGroups([])
    expect(first).toMatchObject({ key: 'ferriskey', label: 'FerrisKey', builtin: true })
    expect(first.tools).toContainEqual({ name: 'get_user', phrase: 'see a user' })
  })

  it('adds the tools of enabled servers only', () => {
    const groups = toolGroups([
      server({ toolList: [{ name: 'contacts.search', description: 'Search contacts.' }] }),
      server({ id: 's2', enabled: false, toolList: [{ name: 'x', description: undefined }] }),
      server({ id: 's3', toolList: [] }),
    ])
    expect(groups.map((g) => g.key)).toEqual(['ferriskey', 's1'])
    expect(groups[1].tools).toEqual([{ name: 'contacts.search', phrase: 'search contacts' }])
  })

  it('looks phrases up by tool name and lists every name once', () => {
    const groups = toolGroups([
      server({ toolList: [{ name: 'get_user', description: 'Something else.' }] }),
    ])
    const phrase = phraseLookup(groups)
    expect(phrase('get_user')).toBe('see a user')
    expect(phrase('unknown')).toBeUndefined()
    expect(allToolNames(groups).filter((n) => n === 'get_user')).toHaveLength(1)
  })
})
