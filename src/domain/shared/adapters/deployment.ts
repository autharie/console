import type { Schemas } from '@/api/api.client'

import type { Deployment, StatusCode } from '../types'
import { formatShortDate } from './date'

type Tone = { status: StatusCode; label: string }

const TONES: Record<Schemas.DeploymentStatus, Tone | null> = {
  pending: { status: 'in', label: 'Provisioning' },
  scheduling: { status: 'in', label: 'Provisioning' },
  in_progress: { status: 'in', label: 'Provisioning' },
  successful: { status: 'ok', label: 'Running' },
  failed: { status: 'er', label: 'Failed' },
  maintenance: { status: 'wa', label: 'Maintenance' },
  upgrade_required: { status: 'wa', label: 'Upgrade required' },
  upgrading: { status: 'in', label: 'Upgrading' },
  stopped: { status: 'wa', label: 'Stopped' },
  deleting: { status: 'in', label: 'Deleting' },
  deleted: null,
}

export const deploymentTone = (status: Schemas.DeploymentStatus) => TONES[status]

const capitalise = (value: string) => value.charAt(0).toUpperCase() + value.slice(1)

const regionOf = (distribution: Schemas.Distribution) =>
  typeof distribution === 'object' && 'customer_cloud' in distribution ? 'Customer cloud' : '—'

export function toDeployment(dto: Schemas.DeploymentView): Deployment | null {
  const base = TONES[dto.status]
  if (!base) return null
  const unreachableSince = dto.unreachable_since ?? undefined
  const tone: Tone = unreachableSince ? { status: 'er', label: 'Unreachable' } : base
  const failure = dto.status === 'failed' ? (dto.failure_reason ?? undefined) : undefined
  return {
    id: dto.id,
    orgId: dto.organisation_id,
    name: dto.name,
    status: tone.status,
    label: tone.label,
    region: regionOf(dto.distribution),
    dataPlane: '—',
    plan: dto.offer ? capitalise(dto.offer) : '—',
    version: dto.version,
    mau: 0,
    maxMau: 0,
    realms: 0,
    updated: formatShortDate(dto.updated_at),
    updatedBy: '—',
    ...(failure ? { failure } : {}),
    ...(unreachableSince ? { unreachableSince } : {}),
  }
}

export const toDeployments = (dtos: ReadonlyArray<Schemas.DeploymentView>): Deployment[] =>
  dtos.flatMap((dto) => toDeployment(dto) ?? [])
