import type { Application } from '@/domain/shared/types'

import type { ApplicationDetail, ApplicationSummary } from './iam-result'

const NOT_REPORTED = '—'

export function applicationType(
  source: Pick<ApplicationSummary, 'serviceAccountEnabled' | 'publicClient'>
) {
  if (source.serviceAccountEnabled) return 'Machine to machine'
  if (source.publicClient) return 'Single-page app'
  return 'Web server'
}

export const toApplication = (
  source: ApplicationSummary,
  detail?: Pick<ApplicationDetail, 'redirectUris'>
): Application => ({
  id: source.id,
  name: source.name,
  type: applicationType(source),
  clientId: source.clientId,
  lastUsed: NOT_REPORTED,
  usage: NOT_REPORTED,
  usageUnit: source.serviceAccountEnabled ? 'tokens' : 'sign-ins',
  redirectUris: detail ? [...detail.redirectUris] : [],
})

export function pagedTotal(page: number, limit: number, count: number, hasMore: boolean) {
  const seen = (page - 1) * limit + count
  return hasMore ? Math.max(seen + 1, page * limit + 1) : seen
}
