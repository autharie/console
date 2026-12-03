import type { Deployment } from '@/domain/shared/types'

import { DEFAULT_SEVERITY, defaultCategory, isCategory } from './data/catalog'
import type { NewTicketSearch } from './search'
import type { Severity, TicketType } from './types'

export type ResolvedDraft = {
  type: TicketType | ''
  deploymentId: string
  category: string
  severity: Severity
  appId: string
  ref: string
}

export function resolveDraft(
  search: NewTicketSearch,
  deployments: readonly Deployment[]
): ResolvedDraft {
  const fromUrl = deployments.find((d) => d.id === search.dep)
  let type: TicketType | '' = ''
  if (search.type === 'deployment') type = 'dep'
  else if (search.type === 'organisation') type = 'org'
  if (fromUrl && !type) type = 'dep'
  const deploymentId = fromUrl?.id ?? (type === 'dep' ? (deployments[0]?.id ?? '') : '')
  let category = search.cat ?? ''
  if (fromUrl?.failure && !category) category = 'provisioning'
  if (!category) category = defaultCategory(type || 'org')
  if (!isCategory(type || 'org', category)) category = defaultCategory(type || 'org')
  const severity = search.sev ?? (fromUrl?.failure ? 'blocked' : DEFAULT_SEVERITY)
  return { type, deploymentId, category, severity, appId: search.app ?? '', ref: search.ref ?? '' }
}

export const draftToSearch = (draft: ResolvedDraft): NewTicketSearch => ({
  type: draft.type === 'dep' ? 'deployment' : draft.type === 'org' ? 'organisation' : undefined,
  dep: draft.type === 'dep' ? draft.deploymentId : undefined,
  sev: draft.type === 'dep' ? draft.severity : undefined,
  cat: draft.category || undefined,
  app: draft.appId || undefined,
  ref: draft.ref || undefined,
})

export const initialSubject = (
  search: NewTicketSearch,
  deployments: readonly Deployment[]
): string => {
  const fromUrl = deployments.find((d) => d.id === search.dep)
  return fromUrl?.failure ? `${fromUrl.name} could not be created` : ''
}

export function validateDraft(type: TicketType | '', subject: string, body: string) {
  const errors: { type?: string; subject?: string; body?: string } = {}
  if (!type) errors.type = 'Pick one'
  if (!subject.trim()) errors.subject = 'Give the request a subject'
  if (body.trim().length < 10) errors.body = 'Describe it in a few words, at least 10 characters'
  return errors
}
