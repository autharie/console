import type { Schemas } from '@/api/api.client'

import { LIMIT_KEYS, type LimitKey, type Limits } from '../types'

const MAX_LIMIT = 2147483647

export const LIMIT_LABELS: Record<LimitKey, string> = {
  deployments: 'Deployments per organisation',
  users: 'Users per deployment',
  mcp_servers: 'MCP servers per deployment',
  policies: 'Policies per deployment',
  webhooks: 'Webhooks per deployment',
}

export const LIMIT_HINTS: Record<LimitKey, string> = {
  deployments: 'How many live deployments one organisation can hold on this offer.',
  users: 'How many end users one deployment can manage. Shown to the customer, not enforced yet.',
  mcp_servers: 'How many MCP servers one deployment can register.',
  policies: 'How many agent policies one deployment can hold.',
  webhooks: 'How many webhooks one deployment can register.',
}

const NOUNS: Record<LimitKey, readonly [one: string, many: string]> = {
  deployments: ['deployment per organisation', 'deployments per organisation'],
  users: ['user', 'users'],
  mcp_servers: ['MCP server', 'MCP servers'],
  policies: ['policy', 'policies'],
  webhooks: ['webhook', 'webhooks'],
}

export const NO_LIMIT = 'No limit'

export const noLimits = (): Limits => ({
  deployments: null,
  users: null,
  mcp_servers: null,
  policies: null,
  webhooks: null,
})

export const toLimits = (wire: Schemas.TierLimits): Limits => ({
  deployments: wire.deployments ?? null,
  users: wire.users ?? null,
  mcp_servers: wire.mcp_servers ?? null,
  policies: wire.policies ?? null,
  webhooks: wire.webhooks ?? null,
})

export const formatCount = (value: number | null) =>
  value === null ? NO_LIMIT : value.toLocaleString('en-US')

export const summarizeLimits = (limits: Limits): string => {
  const parts = LIMIT_KEYS.flatMap((key) => {
    const value = limits[key]
    if (value === null) return []
    return [`${formatCount(value)} ${NOUNS[key][value === 1 ? 0 : 1]}`]
  })
  return parts.length ? parts.join(' · ') : 'No limits'
}

export type ParsedLimit = { ok: true; value: number | null } | { ok: false }

export function parseLimit(input: string): ParsedLimit {
  const text = input.trim()
  if (!text) return { ok: true, value: null }
  if (!/^\d+$/.test(text)) return { ok: false }
  const value = Number(text)
  return value <= MAX_LIMIT ? { ok: true, value } : { ok: false }
}

export const limitInput = (value: number | null) => (value === null ? '' : String(value))
