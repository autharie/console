import type { EndpointDraft } from '@/api/mock/identity.db'

import { isHttpsUrl } from '../../../lib/text'
import {
  headerError,
  retryErrors,
  retryFromDraft,
  retryToDraft,
  type HeaderDraft,
  type RetryDraft,
} from '../../../lib/webhooks'
import type { Endpoint } from '../../../types'
import { checkRules, useFields, type Errors } from '../form-state'

export type EndpointFormValues = {
  name: string
  url: string
  desc: string
  events: string[]
  enabled: boolean
  headers: HeaderDraft[]
} & RetryDraft

export const endpointInitial = (endpoint: Endpoint | null): EndpointFormValues => ({
  name: endpoint?.name ?? '',
  url: endpoint?.url ?? '',
  desc: endpoint?.desc ?? '',
  events: endpoint ? [...endpoint.events] : ['user.created'],
  enabled: endpoint ? endpoint.enabled : true,
  headers: (endpoint?.headers ?? []).map((h) => ({ name: h.name, value: '', kept: true })),
  ...retryToDraft(endpoint?.retry ?? null),
})

export type EndpointForm = ReturnType<typeof useEndpointForm>

export function useEndpointForm(endpoint: Endpoint | null) {
  return useFields<EndpointFormValues>(endpointInitial(endpoint))
}

export type ValidationResult =
  { ok: true; draft: EndpointDraft } | { ok: false; errors: Errors; toast: boolean }

export function validateEndpoint(
  values: EndpointFormValues,
  previous: Endpoint | null,
  endpoints: readonly Endpoint[]
): ValidationResult {
  const required = checkRules([
    { key: 'url', value: values.url, message: 'Enter an HTTPS URL', test: isHttpsUrl },
    { key: 'events', value: values.events.join(','), message: 'Pick at least one event' },
  ])
  if (Object.keys(required).length) return { ok: false, errors: required, toast: true }
  const url = values.url.trim()
  if (endpoints.some((e) => e.id !== previous?.id && e.url === url)) {
    return { ok: false, errors: { url: 'This URL is already an endpoint' }, toast: false }
  }
  const errors: Errors = {}
  if (values.name.trim().length > 80) errors.name = '80 characters at most'
  const headers = headerError(values.headers, previous?.headers ?? [])
  if (headers.error) errors.hdr = headers.error
  Object.entries(retryErrors(values)).forEach(([k, v]) => {
    if (v) errors[k] = v
  })
  if (Object.keys(errors).length) return { ok: false, errors, toast: true }
  return {
    ok: true,
    draft: {
      name: values.name.trim(),
      url,
      desc: values.desc.trim(),
      events: values.events,
      enabled: values.enabled,
      headers: headers.headers,
      retry: retryFromDraft(values),
    },
  }
}
