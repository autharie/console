import type { Schemas } from '@/api/api.client'
import { formatShortDate } from '@/domain/shared/adapters/date'
import type { Release, ReleaseRisk } from '@/domain/shared/types'
import type { NewRelease } from '../types'

export function toReleaseRisk(
  status: Schemas.ReleaseStatus,
  risk: Schemas.BreakingRisk
): ReleaseRisk {
  if (status === 'withdrawn') return 'withdrawn'
  return risk === 'breaking' ? 'breaking' : 'none'
}

export const toRelease = (dto: Schemas.ReleaseInUse): Release => ({
  version: dto.id.version,
  risk: toReleaseRisk(dto.status, dto.risk),
  upgradesFrom: dto.steps_through.length ? dto.steps_through.join(', ') : '—',
  minOperator: dto.minimum_operator_version ?? '—',
  published: formatShortDate(dto.created_at),
  deployments: dto.deployments,
  notes: dto.notes,
})

export const toReleases = (dtos: ReadonlyArray<Schemas.ReleaseInUse>): Release[] =>
  dtos.map(toRelease)

const splitVersions = (value: string): string[] =>
  value
    .split(',')
    .map((part) => part.trim())
    .filter(Boolean)

export const toPublishRequest = (input: NewRelease): Schemas.PublishReleaseRequest => ({
  version: input.version,
  risk: input.risk,
  notes: input.notes,
  steps_through: splitVersions(input.upgradesFrom),
  minimum_operator_version: input.minOperator.trim() || null,
})
