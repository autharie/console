import type { Schemas } from '@/api/api.client'
import type { StatusCode } from '@/domain/shared/types'
import type { UpgradeRequest } from '../types'
import { formatStamp } from './format'

type Tone = { status: StatusCode; label: string }

export function upgradeTone(status: Schemas.ActionStatus): Tone {
  if (status === 'Pending') return { status: 'in', label: 'Queued' }
  if ('Leased' in status || 'Pulled' in status) return { status: 'in', label: 'Handed to Herald' }
  if ('Published' in status) return { status: 'ok', label: 'Done' }
  return { status: 'er', label: 'Failed' }
}

export function targetVersionOf(payload: Schemas.ActionPayload): string {
  const data = payload.data
  if (typeof data === 'object' && data !== null && 'target_version' in data) {
    const value = data.target_version
    if (typeof value === 'string') return value
  }
  return '—'
}

export function toUpgradeRequests(
  entries: ReadonlyArray<Schemas.DataplaneUpgradeActions>,
  planeName: (id: string) => string
): UpgradeRequest[] {
  return entries
    .flatMap((entry) =>
      entry.actions.map((action) => ({
        createdAt: action.metadata.created_at,
        request: {
          id: action.id,
          dataPlane: planeName(entry.dataplane_id),
          version: targetVersionOf(action.payload),
          ...upgradeTone(action.status),
          requested: formatStamp(action.metadata.created_at),
        },
      }))
    )
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map((item) => item.request)
}

export const allAlreadyRequested = (items: ReadonlyArray<Schemas.RequestedUpgradeItem>): boolean =>
  items.length > 0 && items.every((item) => item.already_requested)
