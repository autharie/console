import type { Schemas } from '@/api/api.client'

import { lastSeenLabel } from './agent-client'

export type DiscoveryStatus = { tone: 'ok' | 'wa' | 'er' | 'neutral'; label: string }

export type ServerRow = {
  id: string
  slug: string
  name: string
  url: string
  enabled: boolean
  mcpUrl: string | undefined
  status: DiscoveryStatus
  tools: string
  toolList: ReadonlyArray<ServerTool>
  checked: string | undefined
  message: string | undefined
}

export type ServerTool = { name: string; description: string | undefined }

const PHASE: Record<Schemas.DiscoveryPhase, DiscoveryStatus> = {
  Ready: { tone: 'ok', label: 'Connected' },
  Unreachable: { tone: 'wa', label: 'Not responding' },
  Refused: { tone: 'er', label: 'Refused the connection' },
  Invalid: { tone: 'er', label: 'Invalid answer' },
}

const UNDISCOVERED: DiscoveryStatus = { tone: 'neutral', label: 'Tools not loaded' }

const SLUG = /^[a-z][a-z0-9-]{1,30}$/
const RESERVED = ['ferriskey', 'autharie']
const IPV4 = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/

export const isServerSlug = (value: string) => SLUG.test(value) && !RESERVED.includes(value)

export function slugMessage(value: string): string | undefined {
  if (RESERVED.includes(value)) return 'This short name is reserved'
  if (!SLUG.test(value))
    return 'Lowercase letters, digits and dashes, 2 to 31 characters, starting with a letter'
  return undefined
}

function privateHost(host: string): boolean {
  if (host.startsWith('[') || host.endsWith('.local') || host.endsWith('.internal')) return true
  if (host === 'localhost' || host.endsWith('.localhost') || !host.includes('.')) return true
  const match = IPV4.exec(host)
  if (!match) return false
  const [a, b] = [Number(match[1]), Number(match[2])]
  return (
    a === 0 ||
    a === 10 ||
    a === 127 ||
    (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168) ||
    (a === 100 && b >= 64 && b <= 127)
  )
}

function parseUrl(value: string): URL | undefined {
  try {
    return new URL(value)
  } catch {
    return undefined
  }
}

export function isPublicHttpsUrl(value: string): boolean {
  return urlMessage(value) === undefined
}

export function urlMessage(value: string): string | undefined {
  const url = parseUrl(value)
  if (!url || url.protocol !== 'https:') return 'Use a public https:// URL'
  if (url.username || url.password) return 'The URL must not contain a user name or password'
  if (privateHost(url.hostname)) return 'Use a public https:// URL'
  return undefined
}

export const discoveryStatus = (
  discovery: Schemas.Discovery | null | undefined
): DiscoveryStatus => (discovery ? PHASE[discovery.phase] : UNDISCOVERED)

export function toolCountText(discovery: Schemas.Discovery | null | undefined): string {
  if (!discovery) return '—'
  const count = discovery.tools.length
  const base = count === 0 ? 'No tools' : `${count} ${count === 1 ? 'tool' : 'tools'}`
  return discovery.dropped > 0 ? `${base} · ${discovery.dropped} dropped` : base
}

export function serverRow(server: Schemas.CustomerServer, now = Date.now()): ServerRow {
  return {
    id: server.id,
    slug: server.slug,
    name: server.name,
    url: server.url,
    enabled: server.enabled,
    mcpUrl: server.mcp_url ?? undefined,
    status: discoveryStatus(server.discovery),
    tools: toolCountText(server.discovery),
    toolList: (server.discovery?.tools ?? []).map((tool) => ({
      name: tool.name,
      description: tool.description?.trim() || undefined,
    })),
    checked: server.discovery ? lastSeenLabel(server.discovery.discovered_at, now) : undefined,
    message: server.discovery?.message ?? undefined,
  }
}
