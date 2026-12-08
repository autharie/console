import type { ApplicationKind } from './application-form'

export type ApplicationType = 'native' | 'spa' | 'web' | 'm2m' | 'device'

export type ApplicationShape = {
  serviceAccountEnabled: boolean
  oauthDeviceCodeGrantEnabled: boolean
  clientType: string
  publicClient: boolean
  redirectUris: ReadonlyArray<unknown>
}

export type ApplicationTypeMeta = {
  label: string
  short: string
  description: string
  flow: string
  usesAuthorizationCode: boolean
  holdsSecret: boolean
}

export const APPLICATION_TYPE_META: Record<ApplicationType, ApplicationTypeMeta> = {
  native: {
    label: 'Mobile or desktop',
    short: 'Native',
    description: 'Installed on the user’s device, so its code can be read by anyone holding it.',
    flow: 'Authorization Code + PKCE',
    usesAuthorizationCode: true,
    holdsSecret: true,
  },
  spa: {
    label: 'Single-page app',
    short: 'SPA',
    description: 'Runs entirely in the browser, so it gets no secret and relies on PKCE.',
    flow: 'Authorization Code + PKCE',
    usesAuthorizationCode: true,
    holdsSecret: false,
  },
  web: {
    label: 'Server-rendered web app',
    short: 'Web',
    description: 'Keeps a secret on your server and exchanges the code there.',
    flow: 'Authorization Code',
    usesAuthorizationCode: true,
    holdsSecret: true,
  },
  m2m: {
    label: 'Machine to machine',
    short: 'M2M',
    description: 'A backend or daemon signing in as itself, with no user in front of it.',
    flow: 'Client Credentials',
    usesAuthorizationCode: false,
    holdsSecret: true,
  },
  device: {
    label: 'Device or CLI',
    short: 'Device',
    description: 'No browser on the device: the user approves the request on another screen.',
    flow: 'Device Authorization Grant (RFC 8628)',
    usesAuthorizationCode: false,
    holdsSecret: false,
  },
}

export function inferApplicationType(client: ApplicationShape): ApplicationType {
  if (client.serviceAccountEnabled) return 'm2m'
  if (client.oauthDeviceCodeGrantEnabled && client.redirectUris.length === 0) return 'device'
  if (client.clientType === 'public') return client.publicClient ? 'spa' : 'native'
  return 'web'
}

export const applicationTypeMeta = (type: ApplicationType): ApplicationTypeMeta =>
  APPLICATION_TYPE_META[type]

export type ApplicationTabKey = 'overview' | 'access' | 'settings' | 'secret'

export function availableTabs(type: ApplicationType): ApplicationTabKey[] {
  const meta = APPLICATION_TYPE_META[type]
  return [
    'overview',
    ...(meta.usesAuthorizationCode ? (['access'] as const) : []),
    'settings',
    ...(meta.holdsSecret ? (['secret'] as const) : []),
  ]
}

export function resolveTab(
  type: ApplicationType,
  requested: ApplicationTabKey | undefined
): ApplicationTabKey {
  const tabs = availableTabs(type)
  return requested && tabs.includes(requested) ? requested : 'overview'
}

export type SettingsVisibility = {
  password: boolean
  deviceGrant: boolean
  requirePkce: boolean
  consent: boolean
  backchannel: boolean
  lifetimes: boolean
  redirectCount: boolean
}

export function settingsVisibility(type: ApplicationType): SettingsVisibility {
  const code = APPLICATION_TYPE_META[type].usesAuthorizationCode
  return {
    password: true,
    deviceGrant: true,
    requirePkce: code,
    consent: code,
    backchannel: code,
    lifetimes: true,
    redirectCount: code,
  }
}

export function kindOf(type: ApplicationType): ApplicationKind | null {
  return type === 'device' ? null : type
}
