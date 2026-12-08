import type { Schemas } from '@/api/api.client'

import type { OrganisationSummary } from './iam-result'

export const MAX_ORGANISATION_NAME = 100
export const MAX_ORGANISATION_ALIAS = 63
export const MAX_ORGANISATION_DESCRIPTION = 500
export const MAX_ORGANISATION_DOMAIN = 253
export const MAX_ORGANISATION_REDIRECT_URL = 2048

export const ORGANISATION_FIELD_IDS = {
  name: 'organisation-name',
  alias: 'organisation-alias',
  description: 'organisation-description',
  domain: 'organisation-domain',
  redirectUrl: 'organisation-redirect-url',
} as const

const ALIAS = /^[a-z0-9][a-z0-9-]{0,62}$/
const LABEL = '[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?'
const DOMAIN = new RegExp(`^${LABEL}(\\.${LABEL})*$`)
const URL_START = /^(https?):\/\/([^/?]*)/i
const HOST = /^[A-Za-z0-9.-]+$/
const IPV6 = /^\[[0-9A-Fa-f:.]+\]$/

export type OrganisationDraft = {
  name: string
  alias: string
  description: string
  domain: string
  redirectUrl: string
  enabled: boolean
}

export type OrganisationUpdate = {
  name?: string
  alias?: string
  description?: string | null
  domain?: string | null
  redirectUrl?: string | null
  enabled?: boolean
}

export type OrganisationDraftErrors = {
  name?: string
  alias?: string
  description?: string
  domain?: string
  redirectUrl?: string
}

export const emptyOrganisationDraft = (): OrganisationDraft => ({
  name: '',
  alias: '',
  description: '',
  domain: '',
  redirectUrl: '',
  enabled: true,
})

export const organisationDraftFromOrganisation = (org: OrganisationSummary): OrganisationDraft => ({
  name: org.name,
  alias: org.alias,
  description: org.description,
  domain: org.domain,
  redirectUrl: org.redirectUrl,
  enabled: org.enabled,
})

function hasControl(value: string): boolean {
  for (const char of value) {
    const code = char.charCodeAt(0)
    if (code < 32 || (code >= 127 && code <= 159)) return true
  }
  return false
}

export function nameError(value: string): string | undefined {
  const name = value.trim()
  if (name === '') return 'Give the organisation a name.'
  if (name.length > MAX_ORGANISATION_NAME) {
    return `Use at most ${MAX_ORGANISATION_NAME} characters.`
  }
  if (hasControl(name)) return 'Remove the control characters.'
  return undefined
}

export function aliasError(value: string): string | undefined {
  if (value === '') return 'Give the organisation an alias.'
  if (!ALIAS.test(value)) {
    return `Use 1 to ${MAX_ORGANISATION_ALIAS} lowercase letters, digits or hyphens, starting with a letter or digit.`
  }
  return undefined
}

export function descriptionError(value: string): string | undefined {
  if (value.trim().length > MAX_ORGANISATION_DESCRIPTION) {
    return `Use at most ${MAX_ORGANISATION_DESCRIPTION} characters.`
  }
  if (hasControl(value)) return 'Remove the control characters.'
  return undefined
}

export function domainError(value: string): string | undefined {
  const domain = value.trim().toLowerCase()
  if (domain === '') return undefined
  if (domain.length > MAX_ORGANISATION_DOMAIN) {
    return `Use at most ${MAX_ORGANISATION_DOMAIN} characters.`
  }
  if (!DOMAIN.test(domain)) return 'Enter a domain like clinique-sud.fr.'
  return undefined
}

function splitAuthority(authority: string): { host: string; port?: string } | undefined {
  if (authority.startsWith('[')) {
    const end = authority.indexOf(']')
    if (end < 0) return undefined
    const tail = authority.slice(end + 1)
    if (tail !== '' && !tail.startsWith(':')) return undefined
    return { host: authority.slice(0, end + 1), port: tail ? tail.slice(1) : undefined }
  }
  const colon = authority.lastIndexOf(':')
  if (colon < 0) return { host: authority }
  return { host: authority.slice(0, colon), port: authority.slice(colon + 1) }
}

function isLoopback(host: string): boolean {
  if (host.toLowerCase() === 'localhost' || host === '[::1]') return true
  return (
    /^127\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(host) &&
    host.split('.').every((part) => Number(part) <= 255)
  )
}

export function redirectUrlError(value: string): string | undefined {
  const url = value.trim()
  if (url === '') return undefined
  if (url.length > MAX_ORGANISATION_REDIRECT_URL) {
    return `Use at most ${MAX_ORGANISATION_REDIRECT_URL} characters.`
  }
  const absolute = 'Enter an absolute URL like https://app.example.com/callback.'
  if (/\s/.test(url) || hasControl(url)) return absolute
  if (url.includes('#')) return 'Remove the fragment.'
  const match = URL_START.exec(url)
  if (!match) return 'Use an https:// URL (http:// only on localhost).'
  const authority = splitAuthority(match[2] ?? '')
  if (!authority) return absolute
  const { host, port } = authority
  if (port !== undefined && !/^\d{1,5}$/.test(port)) return absolute
  if (port !== undefined && Number(port) > 65535) return absolute
  if (host === '' || !(HOST.test(host) || IPV6.test(host))) return absolute
  if (match[1]?.toLowerCase() === 'https') return undefined
  if (isLoopback(host)) return undefined
  return 'Use an https:// URL (http:// only on localhost).'
}

export function organisationDraftErrors(draft: OrganisationDraft): OrganisationDraftErrors {
  const errors: OrganisationDraftErrors = {}
  const name = nameError(draft.name)
  if (name) errors.name = name
  const alias = aliasError(draft.alias)
  if (alias) errors.alias = alias
  const description = descriptionError(draft.description)
  if (description) errors.description = description
  const domain = domainError(draft.domain)
  if (domain) errors.domain = domain
  const redirectUrl = redirectUrlError(draft.redirectUrl)
  if (redirectUrl) errors.redirectUrl = redirectUrl
  return errors
}

export const hasOrganisationErrors = (errors: OrganisationDraftErrors): boolean =>
  Object.keys(errors).length > 0

export function slugifyAlias(name: string): string {
  return name
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+/, '')
    .slice(0, MAX_ORGANISATION_ALIAS)
    .replace(/-+$/, '')
}

export type AliasState = { value: string; manual: boolean }

export const followAlias = (state: AliasState, name: string): AliasState =>
  state.manual ? state : { value: slugifyAlias(name), manual: false }

export const editAlias = (value: string): AliasState => ({ value, manual: true })

const TAKEN = /already|in use|exists|taken|duplicate|invalid/i

export const isAliasRejection = (message: string): boolean =>
  /alias/i.test(message) && TAKEN.test(message)

export const isDomainRejection = (message: string): boolean =>
  /domain/i.test(message) && TAKEN.test(message)

export function buildOrganisationUpdate(
  org: OrganisationSummary,
  draft: OrganisationDraft
): OrganisationUpdate {
  const update: OrganisationUpdate = {}
  const name = draft.name.trim()
  if (name !== org.name.trim()) update.name = name
  const alias = draft.alias.trim()
  if (alias !== org.alias) update.alias = alias
  const description = draft.description.trim()
  if (description !== org.description.trim()) update.description = description || null
  const domain = draft.domain.trim().toLowerCase()
  if (domain !== org.domain.trim().toLowerCase()) update.domain = domain || null
  const redirectUrl = draft.redirectUrl.trim()
  if (redirectUrl !== org.redirectUrl.trim()) update.redirectUrl = redirectUrl || null
  if (draft.enabled !== org.enabled) update.enabled = draft.enabled
  return update
}

export function changedFieldErrors(
  org: OrganisationSummary,
  draft: OrganisationDraft
): OrganisationDraftErrors {
  const changed = buildOrganisationUpdate(org, draft)
  const errors = organisationDraftErrors(draft)
  const kept: OrganisationDraftErrors = {}
  for (const key of Object.keys(errors) as (keyof OrganisationDraftErrors)[]) {
    if (changed[key] !== undefined) kept[key] = errors[key]
  }
  return kept
}

export const isEmptyUpdate = (update: OrganisationUpdate): boolean =>
  Object.keys(update).length === 0

export function createOperation(draft: OrganisationDraft): Schemas.IamOperationBody {
  const description = draft.description.trim()
  const domain = draft.domain.trim().toLowerCase()
  const redirectUrl = draft.redirectUrl.trim()
  return {
    type: 'organisations.create',
    name: draft.name.trim(),
    alias: draft.alias.trim(),
    ...(description ? { description } : {}),
    ...(domain ? { domain } : {}),
    ...(redirectUrl ? { redirect_url: redirectUrl } : {}),
    enabled: draft.enabled,
  }
}

export function updateOperation(id: string, update: OrganisationUpdate): Schemas.IamOperationBody {
  return {
    type: 'organisations.update',
    id,
    ...(update.name !== undefined ? { name: update.name } : {}),
    ...(update.alias !== undefined ? { alias: update.alias } : {}),
    ...(update.description !== undefined ? { description: update.description } : {}),
    ...(update.domain !== undefined ? { domain: update.domain } : {}),
    ...(update.redirectUrl !== undefined ? { redirect_url: update.redirectUrl } : {}),
    ...(update.enabled !== undefined ? { enabled: update.enabled } : {}),
  }
}
