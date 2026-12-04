import type { Schemas } from '@/api/api.client'
import { formatShortDate } from '@/domain/shared/adapters/date'
import { audienceLabel, isGlobal } from '../releases/status'
import type { Release } from '../types'

export const toRelease = (dto: Schemas.ReleaseInUse): Release => ({
  version: dto.id.version,
  status: dto.status,
  risk: dto.risk,
  audience: audienceLabel(dto.rollout),
  global: isGlobal(dto.rollout),
  upgradesFrom: dto.steps_through.length ? dto.steps_through.join(', ') : '—',
  minOperator: dto.minimum_operator_version ?? '—',
  published: formatShortDate(dto.created_at),
  deployments: dto.deployments,
  notes: dto.notes,
})

export const toReleases = (dtos: ReadonlyArray<Schemas.ReleaseInUse>): Release[] =>
  dtos.map(toRelease)
