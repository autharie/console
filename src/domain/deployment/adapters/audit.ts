import type { Schemas } from '@/api/api.client'
import type { IconName } from '@/components/mockup'

import type { VersionHistoryEntry } from '../types'

export type ActivityItem = { icon: IconName; name: string; sub: string; time: string }

const LABELS: Record<string, { icon: IconName; name: string }> = {
  'deployment.created': { icon: 'pen', name: 'Instance created' },
  'deployment.updated': { icon: 'sliders', name: 'Settings changed' },
  'deployment.renamed': { icon: 'pen', name: 'Renamed' },
  'deployment.upgraded': { icon: 'up', name: 'Upgraded' },
  'deployment.upgrade_started': { icon: 'up', name: 'Upgrade started' },
  'deployment.stopped': { icon: 'tri', name: 'Paused' },
  'deployment.started': { icon: 'okc', name: 'Resumed' },
  'deployment.deleted': { icon: 'xc', name: 'Deleted' },
  'deployment.network_access.updated': { icon: 'sliders', name: 'Network access changed' },
  'deployment.maintenance_window.updated': { icon: 'sliders', name: 'Maintenance window changed' },
  'deployment.backup_schedule.updated': { icon: 'db', name: 'Backup schedule changed' },
  'deployment.backup.requested': { icon: 'db', name: 'Snapshot requested' },
  'deployment.restored': { icon: 'db', name: 'Restored from a snapshot' },
}

export const isForDeployment = (entry: Schemas.AuditEntry, deploymentId: string): boolean =>
  entry.target.kind === 'Deployment' && entry.target.id === deploymentId

export const isUpgrade = (entry: Schemas.AuditEntry): boolean => /upgrad/i.test(entry.action)

function humanise(action: string): string {
  const tail = action.split('.').slice(1).join(' ').replace(/[_]/g, ' ').trim()
  const text = tail || action
  return text.charAt(0).toUpperCase() + text.slice(1)
}

export type NameLookup = (userId: string) => string | undefined

export function actorName(actor: Schemas.AuditActor, lookup: NameLookup): string {
  if (actor === 'System') return 'Automatic'
  if ('User' in actor) return lookup(actor.User.user_id) ?? 'A member'
  return 'API client'
}

const DAY = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' })

export function agoText(iso: string, now: number): string {
  const seconds = Math.max(0, Math.round((now - Date.parse(iso)) / 1000))
  if (seconds < 60) return 'Just now'
  const minutes = Math.round(seconds / 60)
  if (minutes < 60) return `${minutes} min ago`
  const hours = Math.round(minutes / 60)
  if (hours < 24) return `${hours} hours ago`
  return DAY.format(new Date(iso))
}

const versionOf = (value: unknown): string | null => {
  if (typeof value === 'string') return value
  if (value && typeof value === 'object' && 'version' in value) {
    const v = (value as { version: unknown }).version
    return typeof v === 'string' ? v : null
  }
  return null
}

export function changeText(entry: Schemas.AuditEntry): string {
  const before = versionOf(entry.change?.before)
  const after = versionOf(entry.change?.after)
  return before && after ? `${before} → ${after}` : (after ?? humanise(entry.action))
}

export function activityOf(
  entries: ReadonlyArray<Schemas.AuditEntry>,
  deploymentId: string,
  lookup: NameLookup,
  now: number,
  limit = 5
): ActivityItem[] {
  return entries
    .filter((e) => isForDeployment(e, deploymentId))
    .slice(0, limit)
    .map((e) => {
      const label = LABELS[e.action]
      const change = changeText(e)
      return {
        icon: label?.icon ?? 'pen',
        name: label?.name ?? humanise(e.action),
        sub:
          change === humanise(e.action)
            ? actorName(e.actor, lookup)
            : `${actorName(e.actor, lookup)} · ${change}`,
        time: agoText(e.recorded_at, now),
      }
    })
}

const STAMP = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
  timeZone: 'Europe/Paris',
})

export function versionHistoryOf(
  entries: ReadonlyArray<Schemas.AuditEntry>,
  deploymentId: string,
  lookup: NameLookup
): VersionHistoryEntry[] {
  return entries
    .filter((e) => isForDeployment(e, deploymentId) && isUpgrade(e))
    .map((e) => ({
      id: e.id,
      date: STAMP.format(new Date(e.recorded_at)),
      change: changeText(e),
      by: actorName(e.actor, lookup),
    }))
}
