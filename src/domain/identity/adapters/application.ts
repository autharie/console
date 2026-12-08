import type { Application } from '@/domain/shared/types'

import { APPLICATION_TYPE_META, inferApplicationType } from './application-type'
import type { ApplicationSummary, RedirectEntry } from './iam-result'

const NOT_REPORTED = '—'

export function applicationType(
  source: Pick<ApplicationSummary, 'serviceAccountEnabled' | 'publicClient' | 'clientType'>
) {
  return APPLICATION_TYPE_META[
    inferApplicationType({
      ...source,
      oauthDeviceCodeGrantEnabled: false,
      redirectUris: [],
    })
  ].label
}

export const toApplication = (
  source: ApplicationSummary,
  detail?: { redirectUris: ReadonlyArray<Pick<RedirectEntry, 'value'>> }
): Application => ({
  id: source.id,
  name: source.name,
  type: applicationType(source),
  clientId: source.clientId,
  lastUsed: NOT_REPORTED,
  usage: NOT_REPORTED,
  usageUnit: source.serviceAccountEnabled ? 'tokens' : 'sign-ins',
  redirectUris: detail ? detail.redirectUris.map((entry) => entry.value) : [],
})

export function pagedTotal(page: number, limit: number, count: number, hasMore: boolean) {
  const seen = (page - 1) * limit + count
  return hasMore ? Math.max(seen + 1, page * limit + 1) : seen
}

const DAY = new Intl.DateTimeFormat('en-US', {
  year: 'numeric',
  month: 'short',
  day: 'numeric',
  timeZone: 'UTC',
})

export function formatDay(iso: string | null): string {
  if (!iso) return NOT_REPORTED
  const date = new Date(iso)
  return Number.isNaN(date.getTime()) ? NOT_REPORTED : DAY.format(date)
}

export function protocolLabel(protocol: string): string {
  return protocol === 'openid-connect' ? 'OpenID Connect' : protocol
}

export function clientTypeLabel(clientType: string): string {
  return clientType ? clientType.charAt(0).toUpperCase() + clientType.slice(1) : NOT_REPORTED
}
