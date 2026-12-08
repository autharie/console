export type ApplicationSummary = {
  id: string
  clientId: string
  name: string
  enabled: boolean
  clientType: string
  publicClient: boolean
  serviceAccountEnabled: boolean
  protocol: string
  registrationSource: string
  createdAt: string
}

export type RedirectEntry = { id: string; value: string; enabled: boolean }

export type OriginEntry = { id: string; value: string }

export type ApplicationDetail = ApplicationSummary & {
  directAccessGrantsEnabled: boolean
  requirePkce: boolean
  tokenExchangeEnabled: boolean
  consentRequired: boolean
  oauthDeviceCodeGrantEnabled: boolean
  redirectUris: RedirectEntry[]
  postLogoutRedirectUris: RedirectEntry[]
  webOrigins: OriginEntry[]
  accessTokenLifetime: number | null
  refreshTokenLifetime: number | null
  idTokenLifetime: number | null
  temporaryTokenLifetime: number | null
  backchannelLogoutUri: string | null
  backchannelLogoutSessionRequired: boolean
  updatedAt: string | null
}

export type ApplicationPage = { items: ApplicationSummary[]; nextPage: number | null }

export type UserSummary = {
  id: string
  username: string
  email: string
  firstname: string
  lastname: string
  enabled: boolean
  emailVerified: boolean
  createdAt: string
}

export type UserPage = { items: UserSummary[]; nextPage: number | null }

export type UserSession = {
  id: string
  ipAddress: string
  userAgent: string
  createdAt: string
  lastSeenAt: string
}

export type UserDetail = UserSummary & { requiredActions: string[]; sessions: UserSession[] }

export type UserCreated = { id: string; username: string; temporaryPassword: string }

export type PasswordReset = { id: string; temporaryPassword: string }

export type ApplicationCreated = { id: string; clientId: string; clientSecret: string | null }

export type AdminAccess = { clientId: string; clientSecret: string }

export type RoleSummary = {
  id: string
  name: string
  description: string
  permissions: string[]
  requireMfa: boolean
  createdAt: string
}

export type RoleDetail = RoleSummary & { updatedAt: string | null }

export type RolePage = { items: RoleSummary[]; nextPage: number | null }

export type OrganisationSummary = {
  id: string
  name: string
  alias: string
  description: string
  domain: string
  enabled: boolean
  redirectUrl: string
  createdAt: string
}

export type OrganisationDetail = OrganisationSummary & { updatedAt: string | null }

export type OrganisationPage = { items: OrganisationSummary[]; nextPage: number | null }

export type Record_ = Record<string, unknown>

export const MALFORMED = 'The data plane answered with data this console does not understand.'

export function record(value: unknown): Record_ {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw new Error(MALFORMED)
  }
  return value as Record_
}

export function text(source: Record_, key: string): string {
  const value = source[key]
  if (typeof value !== 'string') throw new Error(MALFORMED)
  return value
}

function flag(source: Record_, key: string): boolean {
  const value = source[key]
  if (typeof value !== 'boolean') throw new Error(MALFORMED)
  return value
}

function optionalNumber(source: Record_, key: string): number | null {
  const value = source[key]
  return typeof value === 'number' ? value : null
}

function summary(source: Record_): ApplicationSummary {
  return {
    id: text(source, 'id'),
    clientId: text(source, 'client_id'),
    name: text(source, 'name'),
    enabled: flag(source, 'enabled'),
    clientType: text(source, 'client_type'),
    publicClient: flag(source, 'public_client'),
    serviceAccountEnabled: flag(source, 'service_account_enabled'),
    protocol: text(source, 'protocol'),
    registrationSource: text(source, 'registration_source'),
    createdAt: text(source, 'created_at'),
  }
}

export function parseApplicationPage(value: unknown): ApplicationPage {
  const source = record(value)
  const items = source.items
  if (!Array.isArray(items)) throw new Error(MALFORMED)
  return { items: items.map((item) => summary(record(item))), nextPage: nextPageOf(source) }
}

export function nextPageOf(source: Record_): number | null {
  const next = source.next_page
  return typeof next === 'number' && Number.isInteger(next) && next >= 1 ? next : null
}

function entries<T>(source: Record_, key: string, read: (entry: Record_) => T): T[] {
  const value = source[key]
  if (!Array.isArray(value)) throw new Error(MALFORMED)
  return value.map((entry) => read(record(entry)))
}

const redirectEntry = (entry: Record_): RedirectEntry => ({
  id: text(entry, 'id'),
  value: text(entry, 'value'),
  enabled: flag(entry, 'enabled'),
})

const originEntry = (entry: Record_): OriginEntry => ({
  id: text(entry, 'id'),
  value: text(entry, 'value'),
})

export function parseApplicationDetail(value: unknown): ApplicationDetail {
  const source = record(value)
  return {
    ...summary(source),
    directAccessGrantsEnabled: flag(source, 'direct_access_grants_enabled'),
    requirePkce: flag(source, 'require_pkce'),
    tokenExchangeEnabled: flag(source, 'token_exchange_enabled'),
    consentRequired: flag(source, 'consent_required'),
    oauthDeviceCodeGrantEnabled: flag(source, 'oauth_device_code_grant_enabled'),
    redirectUris: entries(source, 'redirect_uris', redirectEntry),
    postLogoutRedirectUris: entries(source, 'post_logout_redirect_uris', redirectEntry),
    webOrigins: entries(source, 'web_origins', originEntry),
    accessTokenLifetime: optionalNumber(source, 'access_token_lifetime'),
    refreshTokenLifetime: optionalNumber(source, 'refresh_token_lifetime'),
    idTokenLifetime: optionalNumber(source, 'id_token_lifetime'),
    temporaryTokenLifetime: optionalNumber(source, 'temporary_token_lifetime'),
    backchannelLogoutUri:
      typeof source.backchannel_logout_uri === 'string' ? source.backchannel_logout_uri : null,
    backchannelLogoutSessionRequired: flag(source, 'backchannel_logout_session_required'),
    updatedAt: typeof source.updated_at === 'string' ? source.updated_at : null,
  }
}

function userSummary(source: Record_): UserSummary {
  return {
    id: text(source, 'id'),
    username: text(source, 'username'),
    email: text(source, 'email'),
    firstname: text(source, 'firstname'),
    lastname: text(source, 'lastname'),
    enabled: flag(source, 'enabled'),
    emailVerified: flag(source, 'email_verified'),
    createdAt: text(source, 'created_at'),
  }
}

export function parseUserPage(value: unknown): UserPage {
  const source = record(value)
  const items = source.items
  if (!Array.isArray(items)) throw new Error(MALFORMED)
  return { items: items.map((item) => userSummary(record(item))), nextPage: nextPageOf(source) }
}

export function stringList(source: Record_, key: string): string[] {
  const value = source[key]
  if (!Array.isArray(value) || value.some((entry) => typeof entry !== 'string')) {
    throw new Error(MALFORMED)
  }
  return value as string[]
}

function session(source: Record_): UserSession {
  return {
    id: text(source, 'id'),
    ipAddress: text(source, 'ip_address'),
    userAgent: text(source, 'user_agent'),
    createdAt: text(source, 'created_at'),
    lastSeenAt: text(source, 'last_seen_at'),
  }
}

export function parseUserDetail(value: unknown): UserDetail {
  const source = record(value)
  const sessions = source.sessions
  if (!Array.isArray(sessions)) throw new Error(MALFORMED)
  return {
    ...userSummary(source),
    requiredActions: stringList(source, 'required_actions'),
    sessions: sessions.map((entry) => session(record(entry))),
  }
}

export function parseUserCreated(value: unknown): UserCreated {
  const source = record(value)
  return {
    id: text(source, 'id'),
    username: text(source, 'username'),
    temporaryPassword: text(source, 'temporary_password'),
  }
}

export function parsePasswordReset(value: unknown): PasswordReset {
  const source = record(value)
  return { id: text(source, 'id'), temporaryPassword: text(source, 'temporary_password') }
}

export function parseUserRef(value: unknown): { id: string } {
  return { id: text(record(value), 'id') }
}

export function parseRealmCreated(value: unknown): { id: string; name: string } {
  const source = record(value)
  return { id: text(source, 'id'), name: text(source, 'name') }
}

export function parseRevoked(value: unknown): { id: string; revoked: number } {
  const source = record(value)
  const revoked = source.revoked
  if (typeof revoked !== 'number' || !Number.isInteger(revoked) || revoked < 0) {
    throw new Error(MALFORMED)
  }
  return { id: text(source, 'id'), revoked }
}

export function parseAdminAccess(value: unknown): AdminAccess {
  const source = record(value)
  return { clientId: text(source, 'client_id'), clientSecret: text(source, 'client_secret') }
}

export function parseApplicationCreated(value: unknown): ApplicationCreated {
  const source = record(value)
  const secret = source.client_secret
  return {
    id: text(source, 'id'),
    clientId: text(source, 'client_id'),
    clientSecret: typeof secret === 'string' && secret !== '' ? secret : null,
  }
}

export function parseRevealedSecret(value: unknown): string {
  return text(record(value), 'client_secret')
}

export function parseApplicationRef(value: unknown): { id: string } {
  return { id: text(record(value), 'id') }
}

function roleSummary(source: Record_): RoleSummary {
  return {
    id: text(source, 'id'),
    name: text(source, 'name'),
    description: text(source, 'description'),
    permissions: stringList(source, 'permissions'),
    requireMfa: flag(source, 'require_mfa'),
    createdAt: text(source, 'created_at'),
  }
}

export function parseRolePage(value: unknown): RolePage {
  const source = record(value)
  const items = source.items
  if (!Array.isArray(items)) throw new Error(MALFORMED)
  return { items: items.map((item) => roleSummary(record(item))), nextPage: nextPageOf(source) }
}

export function parseRoleDetail(value: unknown): RoleDetail {
  const source = record(value)
  return {
    ...roleSummary(source),
    updatedAt: typeof source.updated_at === 'string' ? source.updated_at : null,
  }
}

export function parseRoleRef(value: unknown): { id: string } {
  return { id: text(record(value), 'id') }
}

function organisationSummary(source: Record_): OrganisationSummary {
  return {
    id: text(source, 'id'),
    name: text(source, 'name'),
    alias: text(source, 'alias'),
    description: text(source, 'description'),
    domain: text(source, 'domain'),
    enabled: flag(source, 'enabled'),
    redirectUrl: text(source, 'redirect_url'),
    createdAt: text(source, 'created_at'),
  }
}

export function parseOrganisationPage(value: unknown): OrganisationPage {
  const source = record(value)
  const items = source.items
  if (!Array.isArray(items)) throw new Error(MALFORMED)
  return {
    items: items.map((item) => organisationSummary(record(item))),
    nextPage: nextPageOf(source),
  }
}

export function parseOrganisationDetail(value: unknown): OrganisationDetail {
  const source = record(value)
  return {
    ...organisationSummary(source),
    updatedAt: typeof source.updated_at === 'string' ? source.updated_at : null,
  }
}

export function parseOrganisationRef(value: unknown): { id: string } {
  return { id: text(record(value), 'id') }
}

export function parseJson(raw: string): unknown {
  try {
    return JSON.parse(raw)
  } catch {
    throw new Error(MALFORMED)
  }
}
