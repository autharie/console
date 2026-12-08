import type { Schemas } from '@/api/api.client'

import { MAX_URI, isRedirectUri, nameError } from './application-form'
import {
  APPLICATION_TYPE_META,
  inferApplicationType,
  type ApplicationType,
} from './application-type'
import type { ApplicationDetail } from './iam-result'

export type ListEntry = { value: string; enabled: boolean }

export type ApplicationDraft = {
  name: string
  enabled: boolean
  requirePkce: boolean
  consentRequired: boolean
  directAccessGrantsEnabled: boolean
  oauthDeviceCodeGrantEnabled: boolean
  backchannelLogoutUri: string
  backchannelLogoutSessionRequired: boolean
  accessTokenMinutes: string
  refreshTokenMinutes: string
  idTokenMinutes: string
  temporaryTokenMinutes: string
  redirectUris: ListEntry[]
  postLogoutRedirectUris: ListEntry[]
  webOrigins: string[]
}

export type ApplicationUpdate = {
  name?: string
  enabled?: boolean
  consentRequired?: boolean
  requirePkce?: boolean
  directAccessGrantsEnabled?: boolean
  oauthDeviceCodeGrantEnabled?: boolean
  accessTokenLifetime?: number | null
  refreshTokenLifetime?: number | null
  idTokenLifetime?: number | null
  temporaryTokenLifetime?: number | null
  backchannelLogoutUri?: string | null
  backchannelLogoutSessionRequired?: boolean
  redirectUris?: ListEntry[]
  postLogoutRedirectUris?: ListEntry[]
  webOrigins?: string[]
}

export const MAX_LIFETIME_SECONDS = 2_592_000
export const MAX_LIFETIME_MINUTES = MAX_LIFETIME_SECONDS / 60

const MINUTES = /^\d+(\.\d+)?$/

export function secondsToMinutes(seconds: number | null): string {
  if (seconds === null) return ''
  if (seconds % 60 === 0) return String(seconds / 60)
  return String(Math.round((seconds / 60) * 100) / 100)
}

export type ParsedMinutes = { seconds: number | null } | { error: string }

export function minutesToSeconds(text: string): ParsedMinutes {
  const value = text.trim()
  if (value === '') return { seconds: null }
  if (!MINUTES.test(value)) return { error: 'Enter a number of minutes, like 5.' }
  const seconds = Math.round(Number(value) * 60)
  if (seconds < 1 || seconds > MAX_LIFETIME_SECONDS) {
    return { error: `Use between 1 second and ${MAX_LIFETIME_MINUTES} minutes (30 days).` }
  }
  return { seconds }
}

export function draftFromDetail(detail: ApplicationDetail): ApplicationDraft {
  return {
    name: detail.name,
    enabled: detail.enabled,
    requirePkce: detail.requirePkce,
    consentRequired: detail.consentRequired,
    directAccessGrantsEnabled: detail.directAccessGrantsEnabled,
    oauthDeviceCodeGrantEnabled: detail.oauthDeviceCodeGrantEnabled,
    backchannelLogoutUri: detail.backchannelLogoutUri ?? '',
    backchannelLogoutSessionRequired: detail.backchannelLogoutSessionRequired,
    accessTokenMinutes: secondsToMinutes(detail.accessTokenLifetime),
    refreshTokenMinutes: secondsToMinutes(detail.refreshTokenLifetime),
    idTokenMinutes: secondsToMinutes(detail.idTokenLifetime),
    temporaryTokenMinutes: secondsToMinutes(detail.temporaryTokenLifetime),
    redirectUris: detail.redirectUris.map(({ value, enabled }) => ({ value, enabled })),
    postLogoutRedirectUris: detail.postLogoutRedirectUris.map(({ value, enabled }) => ({
      value,
      enabled,
    })),
    webOrigins: detail.webOrigins.map((origin) => origin.value),
  }
}

export function syncEntries(current: readonly ListEntry[], values: readonly string[]): ListEntry[] {
  const known = new Map(current.map((entry) => [entry.value, entry]))
  return values.map((value) => known.get(value) ?? { value, enabled: true })
}

export function toggleEntry(
  current: readonly ListEntry[],
  value: string,
  enabled: boolean
): ListEntry[] {
  return current.map((entry) => (entry.value === value ? { ...entry, enabled } : entry))
}

export type ListDelta = { added: number; removed: number; toggled: number }

export function listDelta(before: readonly ListEntry[], after: readonly ListEntry[]): ListDelta {
  const was = new Map(before.map((entry) => [entry.value, entry.enabled]))
  const is = new Map(after.map((entry) => [entry.value, entry.enabled]))
  let added = 0
  let toggled = 0
  for (const [value, enabled] of is) {
    if (!was.has(value)) added += 1
    else if (was.get(value) !== enabled) toggled += 1
  }
  const removed = [...was.keys()].filter((value) => !is.has(value)).length
  return { added, removed, toggled }
}

const deltaTotal = (delta: ListDelta): number => delta.added + delta.removed + delta.toggled

const asEntries = (values: readonly string[]): ListEntry[] =>
  values.map((value) => ({ value, enabled: true }))

const trimmedLogout = (value: string): string => value.trim()

type Scalar = Exclude<
  keyof ApplicationDraft,
  'redirectUris' | 'postLogoutRedirectUris' | 'webOrigins'
>

const COMMON_SCALARS: ReadonlyArray<Scalar> = [
  'name',
  'enabled',
  'directAccessGrantsEnabled',
  'oauthDeviceCodeGrantEnabled',
  'accessTokenMinutes',
  'refreshTokenMinutes',
  'idTokenMinutes',
  'temporaryTokenMinutes',
]

const CODE_SCALARS: ReadonlyArray<Scalar> = [
  'requirePkce',
  'consentRequired',
  'backchannelLogoutUri',
  'backchannelLogoutSessionRequired',
]

export const detailType = (detail: ApplicationDetail): ApplicationType =>
  inferApplicationType(detail)

const usesCode = (type: ApplicationType): boolean =>
  APPLICATION_TYPE_META[type].usesAuthorizationCode

const scalarsFor = (type: ApplicationType): ReadonlyArray<Scalar> =>
  usesCode(type) ? [...COMMON_SCALARS, ...CODE_SCALARS] : COMMON_SCALARS

function normalised(draft: ApplicationDraft, key: Scalar): string | boolean {
  const value = draft[key]
  return typeof value === 'string' ? value.trim() : value
}

const scalarChanged = (base: ApplicationDraft, draft: ApplicationDraft, key: Scalar): boolean =>
  normalised(base, key) !== normalised(draft, key)

export function countChanges(detail: ApplicationDetail, draft: ApplicationDraft): number {
  const base = draftFromDetail(detail)
  const type = detailType(detail)
  const scalars = scalarsFor(type).filter((key) => scalarChanged(base, draft, key)).length
  if (!usesCode(type)) return scalars
  const origins = listDelta(asEntries(base.webOrigins), asEntries(draft.webOrigins))
  return (
    scalars +
    deltaTotal(listDelta(base.redirectUris, draft.redirectUris)) +
    deltaTotal(listDelta(base.postLogoutRedirectUris, draft.postLogoutRedirectUris)) +
    deltaTotal(origins)
  )
}

const lifetimeOf = (text: string): number | null | undefined => {
  const parsed = minutesToSeconds(text)
  return 'error' in parsed ? undefined : parsed.seconds
}

export function buildUpdate(detail: ApplicationDetail, draft: ApplicationDraft): ApplicationUpdate {
  const base = draftFromDetail(detail)
  const type = detailType(detail)
  const code = usesCode(type)
  const changed = (key: Scalar) => scalarsFor(type).includes(key) && scalarChanged(base, draft, key)
  const update: ApplicationUpdate = {}
  if (changed('name')) update.name = draft.name.trim()
  if (changed('enabled')) update.enabled = draft.enabled
  if (changed('consentRequired')) update.consentRequired = draft.consentRequired
  if (changed('requirePkce')) update.requirePkce = draft.requirePkce
  if (changed('directAccessGrantsEnabled')) {
    update.directAccessGrantsEnabled = draft.directAccessGrantsEnabled
  }
  if (changed('oauthDeviceCodeGrantEnabled')) {
    update.oauthDeviceCodeGrantEnabled = draft.oauthDeviceCodeGrantEnabled
  }
  if (changed('backchannelLogoutSessionRequired')) {
    update.backchannelLogoutSessionRequired = draft.backchannelLogoutSessionRequired
  }
  if (changed('backchannelLogoutUri')) {
    update.backchannelLogoutUri = trimmedLogout(draft.backchannelLogoutUri) || null
  }
  const lifetimes = [
    ['accessTokenMinutes', 'accessTokenLifetime'],
    ['refreshTokenMinutes', 'refreshTokenLifetime'],
    ['idTokenMinutes', 'idTokenLifetime'],
    ['temporaryTokenMinutes', 'temporaryTokenLifetime'],
  ] as const
  for (const [minutes, lifetime] of lifetimes) {
    if (!changed(minutes)) continue
    const seconds = lifetimeOf(draft[minutes])
    if (seconds !== undefined) update[lifetime] = seconds
  }
  if (!code) return update
  if (deltaTotal(listDelta(base.redirectUris, draft.redirectUris)) > 0) {
    update.redirectUris = draft.redirectUris.map((entry) => ({ ...entry }))
  }
  if (deltaTotal(listDelta(base.postLogoutRedirectUris, draft.postLogoutRedirectUris)) > 0) {
    update.postLogoutRedirectUris = draft.postLogoutRedirectUris.map((entry) => ({ ...entry }))
  }
  if (deltaTotal(listDelta(asEntries(base.webOrigins), asEntries(draft.webOrigins))) > 0) {
    update.webOrigins = [...draft.webOrigins]
  }
  return update
}

export type DraftErrors = Partial<
  Record<
    | 'name'
    | 'backchannelLogoutUri'
    | 'accessTokenMinutes'
    | 'refreshTokenMinutes'
    | 'idTokenMinutes'
    | 'temporaryTokenMinutes',
    string
  >
>

export function draftErrors(draft: ApplicationDraft, type?: ApplicationType): DraftErrors {
  const errors: DraftErrors = {}
  const name = nameError(draft.name)
  if (name) errors.name = name
  const logout = trimmedLogout(draft.backchannelLogoutUri)
  if ((type === undefined || usesCode(type)) && logout && !isRedirectUri(logout, 'web')) {
    errors.backchannelLogoutUri = `Use a full https:// URL of at most ${MAX_URI} characters. Plain http is only accepted for localhost.`
  }
  for (const key of [
    'accessTokenMinutes',
    'refreshTokenMinutes',
    'idTokenMinutes',
    'temporaryTokenMinutes',
  ] as const) {
    const parsed = minutesToSeconds(draft[key])
    if ('error' in parsed) errors[key] = parsed.error
  }
  return errors
}

export const hasErrors = (errors: DraftErrors): boolean => Object.keys(errors).length > 0

export function updateOperation(id: string, update: ApplicationUpdate): Schemas.IamOperationBody {
  const entry = ({ value, enabled }: ListEntry) => ({ value, enabled })
  return {
    type: 'applications.update',
    id,
    ...(update.name !== undefined ? { name: update.name.trim() } : {}),
    ...(update.enabled !== undefined ? { enabled: update.enabled } : {}),
    ...(update.consentRequired !== undefined ? { consent_required: update.consentRequired } : {}),
    ...(update.requirePkce !== undefined ? { require_pkce: update.requirePkce } : {}),
    ...(update.directAccessGrantsEnabled !== undefined
      ? { direct_access_grants_enabled: update.directAccessGrantsEnabled }
      : {}),
    ...(update.oauthDeviceCodeGrantEnabled !== undefined
      ? { oauth_device_code_grant_enabled: update.oauthDeviceCodeGrantEnabled }
      : {}),
    ...(update.accessTokenLifetime !== undefined
      ? { access_token_lifetime: update.accessTokenLifetime }
      : {}),
    ...(update.refreshTokenLifetime !== undefined
      ? { refresh_token_lifetime: update.refreshTokenLifetime }
      : {}),
    ...(update.idTokenLifetime !== undefined ? { id_token_lifetime: update.idTokenLifetime } : {}),
    ...(update.temporaryTokenLifetime !== undefined
      ? { temporary_token_lifetime: update.temporaryTokenLifetime }
      : {}),
    ...(update.backchannelLogoutUri !== undefined
      ? { backchannel_logout_uri: update.backchannelLogoutUri }
      : {}),
    ...(update.backchannelLogoutSessionRequired !== undefined
      ? { backchannel_logout_session_required: update.backchannelLogoutSessionRequired }
      : {}),
    ...(update.redirectUris !== undefined ? { redirect_uris: update.redirectUris.map(entry) } : {}),
    ...(update.postLogoutRedirectUris !== undefined
      ? { post_logout_redirect_uris: update.postLogoutRedirectUris.map(entry) }
      : {}),
    ...(update.webOrigins !== undefined ? { web_origins: [...update.webOrigins] } : {}),
  }
}
