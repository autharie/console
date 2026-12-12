import type { Schemas } from '@/api/api.client'

import type { DataPlane, StatusCode } from '../types'
import { formatAgo } from './date'

export const STALE_HEARTBEAT_MS = 3 * 60 * 1000

type Tone = { status: StatusCode; label: string }

function toneOf(plane: Schemas.DataPlane, now: number): Tone {
  switch (plane.status) {
    case 'provisioning':
      return {
        status: 'in',
        label: plane.blueprint ? 'Building cluster' : 'Waiting for first report',
      }
    case 'active': {
      const seen = plane.last_seen_at ? new Date(plane.last_seen_at).getTime() : null
      return seen !== null && now - seen > STALE_HEARTBEAT_MS
        ? { status: 'wa', label: 'Degraded' }
        : { status: 'ok', label: 'Ready' }
    }
    case 'draining':
      return { status: 'wa', label: 'Draining' }
    case 'disabled':
      return { status: 'wa', label: 'Disabled' }
    case 'failed':
      return { status: 'er', label: 'Failed' }
  }
}

const ownerOf = (allocation: Schemas.DataPlaneAllocation) => {
  if (allocation === 'shared') return 'Autharie'
  if ('exclusive' in allocation) return 'One deployment'
  return 'dedicated' in allocation ? 'Dedicated' : 'Customer'
}

export const canReshape = (plane: Schemas.DataPlane): boolean =>
  Boolean(plane.shape) &&
  !plane.pending_shape &&
  (plane.status === 'active' || plane.status === 'draining')

export function toDataPlane(plane: Schemas.DataPlane, now: number): DataPlane {
  const tone = toneOf(plane, now)
  return {
    id: plane.id,
    name: `${plane.region}-${plane.id.slice(0, 4)}`,
    provider: '—',
    region: plane.region,
    status: tone.status,
    label: tone.label,
    cpu: [0, Math.round(plane.capacity.cpu_millis / 1000)],
    memory: [0, Math.round(plane.capacity.memory_mib / 1024)],
    storage: [0, plane.capacity.storage_gib],
    deployments: 0,
    owner: ownerOf(plane.allocation),
    lastSeen: formatAgo(plane.last_seen_at, now),
    version: plane.operator_version ?? '—',
    shape: plane.shape ?? null,
    pendingShape: plane.pending_shape ?? null,
    reshapeFailure: plane.reshape_failure ?? null,
    reshapable: canReshape(plane),
    shared: plane.allocation === 'shared',
  }
}
