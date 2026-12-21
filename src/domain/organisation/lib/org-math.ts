import { fmt } from '@/lib/seeded'
import type { Deployment } from '@/domain/shared/types'

import { formatDayTime } from '../adapters/format'
import { isBehind } from '../adapters/release'

import type { AttentionItem, AttentionKind } from '../types'

export const GROWTH = 1.2

export const forecastOf = (d: Deployment) => Math.round(d.mau * GROWTH)

export const isOverQuota = (d: Deployment) =>
  d.status !== 'er' && d.maxMau > 0 && forecastOf(d) > d.maxMau

export const quotaRatio = (d: Deployment) => (d.maxMau > 0 ? d.mau / d.maxMau : 0)

export const needsAttention = (d: Deployment) => d.status !== 'ok' || quotaRatio(d) > 0.8

export const isOutdated = (d: Deployment, latest: string | null) => isBehind(d.version, latest)

export const slug = (value: string) =>
  value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')

export const initialsOf = (name: string) =>
  name
    .split(/\s+/)
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()

const ORDER: Record<AttentionKind, number> = { er: 0, wa: 1, in: 2 }

export function buildAttention(
  deployments: ReadonlyArray<Deployment>,
  latest: string | null
): AttentionItem[] {
  const items: AttentionItem[] = []
  deployments
    .filter((d) => d.failure)
    .forEach((d) =>
      items.push({
        key: `fail-${d.id}`,
        kind: 'er',
        title: `${d.name} could not be created`,
        detail: d.failure ?? '',
        action: { type: 'retry', deploymentId: d.id },
      })
    )
  deployments.forEach((d) => {
    if (!d.unreachableSince) return
    items.push({
      key: `unreachable-${d.id}`,
      kind: 'er',
      title: `${d.name} is not answering health checks`,
      detail: `No answer since ${formatDayTime(d.unreachableSince)} UTC.`,
      action: { type: 'none' },
    })
  })
  deployments.filter(isOverQuota).forEach((d) => {
    const over = forecastOf(d) - d.maxMau
    const starter =
      d.plan === 'Starter'
        ? ` Extra users cost about €${(over * 0.05).toFixed(2)} on Starter, or switch to Business (25,000 included).`
        : ''
    items.push({
      key: `quota-${d.id}`,
      kind: 'wa',
      title: `${d.name} is at ${Math.round(quotaRatio(d) * 100)}% of its MAU quota`,
      detail: `${fmt(d.mau)} of ${fmt(d.maxMau)} in 30 days, about ${fmt(forecastOf(d))} by month end.${starter}`,
      action: { type: 'plan' },
    })
  })
  deployments
    .filter((d) => isOutdated(d, latest) && d.status === 'ok')
    .forEach((d) =>
      items.push({
        key: `upgrade-${d.id}`,
        kind: 'in',
        title: `${d.name} runs ${d.version}, ${latest} is available`,
        detail: 'Upgrade it from the deployment page.',
        action: { type: 'upgrade', deploymentId: d.id },
      })
    )
  return items.sort((a, b) => ORDER[a.kind] - ORDER[b.kind])
}

export const SEATS_PER_ROW = 10
export const SEATS_MAX_ROWS = 3

export type SeatLayout = { members: number; pending: number; free: number; hidden: number }

export function seatLayout(members: number, pending: number, maxUsers: number): SeatLayout {
  const capacity = SEATS_PER_ROW * SEATS_MAX_ROWS
  const total = Math.max(maxUsers, members + pending)
  if (total <= capacity) {
    return { members, pending, free: total - members - pending, hidden: 0 }
  }
  const shown = capacity - 1
  const m = Math.min(members, shown)
  const p = Math.min(pending, shown - m)
  return { members: m, pending: p, free: shown - m - p, hidden: total - shown }
}

export const DEPLOYMENT_CARDS_BELOW = 3

export type DeploymentsLayout = 'cards' | 'list'

export const deploymentsLayout = (count: number): DeploymentsLayout =>
  count > 0 && count < DEPLOYMENT_CARDS_BELOW ? 'cards' : 'list'

export const attentionFirst = (items: ReadonlyArray<AttentionItem>): boolean => items.length > 0
