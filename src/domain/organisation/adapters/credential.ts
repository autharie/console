import type { Schemas } from '@/api/api.client'
import { formatAgo } from '@/domain/shared/adapters/date'

import type { Credential, ProviderKey } from '../types'
import { formatFullDay } from './format'

const PROVIDER_KEYS: Record<Schemas.Provider, ProviderKey> = { scaleway: 'SCW', ovh: 'OVH' }

export const toCredential = (dto: Schemas.CloudCredentialResponse, now: number): Credential => ({
  id: dto.id,
  name: dto.label,
  provider: PROVIDER_KEYS[dto.provider] ?? 'SCW',
  region: '—',
  lastChecked: formatAgo(dto.scope_checked_at, now),
  created: formatFullDay(dto.created_at),
})

export const scalewaySecret = (values: Record<string, string>) =>
  JSON.stringify({
    access_key: values.ak.trim(),
    secret_key: values.sk.trim(),
    project_id: values.pid.trim(),
    organization_id: values.oid.trim(),
  })

export const scalewayRequest = (
  values: Record<string, string>
): Schemas.RegisterCloudCredentialRequest => ({
  provider: 'scaleway',
  label: values.label.trim(),
  secret: scalewaySecret(values),
})

export const connectableProviders = (available: ReadonlyArray<Schemas.Provider>) =>
  available.map((provider) => PROVIDER_KEYS[provider])
