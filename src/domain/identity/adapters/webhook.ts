import type { Schemas } from '@/api/api.client'

import { hostOf } from '../lib/text'
import type { ApiEndpoint, EndpointDraft, EndpointOverlay } from '../types'

const MAX_NAME = 100

export function toEndpoint(view: Schemas.WebhookView, overlay?: EndpointOverlay): ApiEndpoint {
  const state = view.state
  return {
    id: view.id,
    name: view.name,
    url: view.endpoint,
    desc: view.description ?? '',
    events: [...view.events],
    enabled: overlay?.enabled ?? true,
    broken: state.phase === 'Failed',
    headers: view.headers.map((name) => ({ name, value: '' })),
    retry: overlay?.retry ?? null,
    phase: state.phase,
    ...(state.phase === 'Failed' ? { reason: state.reason } : {}),
    secretVersion: view.secret_version ?? null,
  }
}

export const endpointsOfRealm = (views: readonly Schemas.WebhookView[], realm: string) =>
  views.filter((view) => view.realm === realm)

export const hasPendingWebhook = (views: readonly Schemas.WebhookView[]) =>
  views.some((view) => view.state.phase === 'Pending')

export type WebhookDraft = Pick<EndpointDraft, 'name' | 'url' | 'desc' | 'events' | 'headers'>

export function toWebhookRequest(draft: WebhookDraft, realm: string): Schemas.WebhookRequestBody {
  const name = draft.name.trim() || hostOf(draft.url.trim())
  return {
    realm,
    name: name.slice(0, MAX_NAME),
    description: draft.desc.trim() || null,
    endpoint: draft.url.trim(),
    events: draft.events,
    headers: draft.headers.map((header) =>
      header.value ? { name: header.name, value: header.value } : { name: header.name }
    ),
  }
}

export type RequestOutcome = 'pending' | 'done' | 'failed' | 'missing'

export function requestOutcome(
  view: Pick<Schemas.WebhookView, 'requests'>,
  requestId: string
): { outcome: RequestOutcome; message: string | null } {
  const found = view.requests.find((request) => request.id === requestId)
  if (!found) return { outcome: 'missing', message: null }
  return { outcome: found.phase, message: found.message ?? null }
}

export function secretRotated(
  view: Pick<Schemas.WebhookView, 'requests' | 'secret_version'>,
  requestId: string,
  versionBefore: number | null
): boolean {
  const { outcome } = requestOutcome(view, requestId)
  return outcome === 'done' && (view.secret_version ?? 0) > (versionBefore ?? 0)
}
