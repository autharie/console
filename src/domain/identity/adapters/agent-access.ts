import type { Schemas } from '@/api/api.client'

const PHASE: Record<Schemas.AgentsPhase, string> = {
  Ready: 'Ready',
  Applying: 'Applying the change',
  Failed: 'Failed',
}

export const GATEWAY_NOT_READY =
  'The gateway client is not ready yet; creating agents may fail until it is.'

const FALLBACK_REALM = 'master'

export function accessStatusLines(view: Pick<Schemas.AgentsView, 'status' | 'enabled'>): string[] {
  const status = view.status
  if (!status || !view.enabled) return []
  const lines = [PHASE[status.phase]]
  if (!status.gateway_client_ready) lines.push(GATEWAY_NOT_READY)
  const message = status.message?.trim()
  if (message) lines.push(message)
  return lines
}

export function realmToSend(current: string | null | undefined, pageRealm: string | undefined) {
  return current || pageRealm || FALLBACK_REALM
}

export function realmOptions(
  names: ReadonlyArray<string>,
  current: string
): ReadonlyArray<readonly [string, string]> {
  const all = current && !names.includes(current) ? [current, ...names] : names
  return [...new Set(all)].map((name) => [name, name] as const)
}

export function accessChange(
  view: Pick<Schemas.AgentsView, 'realm'>,
  enabled: boolean,
  pageRealm: string | undefined
): Schemas.PutAgentsRequest {
  return { enabled, realm: realmToSend(view.realm, pageRealm) }
}
