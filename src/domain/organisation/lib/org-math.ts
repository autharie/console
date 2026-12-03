import { fmt, NOW } from '@/lib/seeded'
import type { Deployment } from '@/domain/shared/types'

import type { AttentionItem, AttentionKind } from '../types'

export const GROWTH = 1.2

export const forecastOf = (d: Deployment) => Math.round(d.mau * GROWTH)

export const isOverQuota = (d: Deployment) =>
  d.status !== 'er' && d.maxMau > 0 && forecastOf(d) > d.maxMau

export const needsAttention = (d: Deployment) => d.status !== 'ok' || d.mau / d.maxMau > 0.8

export const isOutdated = (d: Deployment) => d.version === '0.9.1'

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

export function buildAttention(deployments: ReadonlyArray<Deployment>): AttentionItem[] {
  const pilotDays = Math.round((new Date(2027, 0, 31).getTime() - NOW.getTime()) / 864e5)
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
  deployments.filter(isOverQuota).forEach((d) => {
    const over = forecastOf(d) - d.maxMau
    const starter =
      d.plan === 'Starter'
        ? ` Extra users cost about €${(over * 0.05).toFixed(2)} on Starter, or switch to Business (25,000 included).`
        : ''
    items.push({
      key: `quota-${d.id}`,
      kind: 'wa',
      title: `${d.name} is at ${Math.round((d.mau / d.maxMau) * 100)}% of its MAU quota`,
      detail: `${fmt(d.mau)} of ${fmt(d.maxMau)} today, about ${fmt(forecastOf(d))} by Dec 31.${starter}`,
      action: { type: 'plan' },
    })
  })
  deployments
    .filter((d) => isOutdated(d) && d.status === 'ok')
    .forEach((d) =>
      items.push({
        key: `upgrade-${d.id}`,
        kind: 'in',
        title: `${d.name} runs 0.9.1, 0.9.2 is available`,
        detail: 'Installed by itself in the next maintenance window, Sun Dec 6 03:00.',
        action: { type: 'upgrade', deploymentId: d.id },
      })
    )
  items.push({
    key: 'pilot',
    kind: 'in',
    title: `The pilot ends in ${pilotDays} days`,
    detail:
      'Free until Jan 31, 2027. From Feb 1 the estimate is €439 per month at the current usage.',
    action: { type: 'pilot' },
  })
  return items.sort((a, b) => ORDER[a.kind] - ORDER[b.kind])
}
