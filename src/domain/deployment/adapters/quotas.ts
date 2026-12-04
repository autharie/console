import type { Schemas } from '@/api/api.client'
import type { MeterItem } from '@/components/mockup'

import { QUOTAS } from '../data/metrics'

const TITLES: Record<Schemas.QuotaKind, string> = {
  users: 'Monthly active users',
  mcp_servers: 'MCP servers',
  policies: 'Policies',
  webhooks: 'Webhooks',
}

const LOCAL_ROWS = QUOTAS.filter((q) => q.label !== 'Monthly active users')

export function quotaItems(
  quotas: ReadonlyArray<Schemas.DeploymentQuotaView>,
  activeUsers: number | null
): MeterItem[] {
  const api = quotas.map((q): MeterItem => {
    const limited = q.quota.type === 'limited'
    const max = q.quota.type === 'limited' ? q.quota.max : 0
    const value = q.kind === 'users' ? (activeUsers ?? 0) : 0
    const text =
      q.kind === 'users'
        ? limited
          ? `${value.toLocaleString('en-US')} of ${max.toLocaleString('en-US')}`
          : `${value.toLocaleString('en-US')}, unlimited`
        : limited
          ? `Up to ${max.toLocaleString('en-US')}`
          : 'Unlimited'
    return { label: TITLES[q.kind], value, max, text }
  })
  const users = api.filter((item) => item.label === TITLES.users)
  const rest = api.filter((item) => item.label !== TITLES.users)
  return [...users, ...LOCAL_ROWS, ...rest]
}
