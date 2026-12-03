export interface AppConfig {
  apiUrl: string
  oidcIssuerUrl: string
  oidcClientId: string
}

export interface BuildEnv {
  PROD: boolean
  VITE_API_URL?: string
  VITE_OIDC_ISSUER_URL?: string
  VITE_OIDC_CLIENT_ID?: string
}

export interface ConfigFile {
  api_url?: unknown
  oidc_issuer_url?: unknown
  oidc_client_id?: unknown
}

const DEV_API_URL = 'http://localhost:7777'

// public/config.json ships as a template the container fills in when it
// starts. The dev server serves it untouched, and "${OIDC_ISSUER_URL}" is a
// non-empty string that would pass for a value.
export function isUnsubstituted(value: string): boolean {
  return /^\$\{[A-Z_]+\}$/.test(value)
}

function pick(fromFile: unknown, fromEnv: string | undefined): string | undefined {
  if (typeof fromFile === 'string') {
    const value = fromFile.trim()
    if (value && !isUnsubstituted(value)) return value
  }
  return fromEnv?.trim() || undefined
}

export function resolveApiUrl(configured: string | undefined, prod: boolean): string {
  if (!prod) return configured || DEV_API_URL
  if (!configured) throw new Error('API_URL is required in a production build.')
  if (new URL(configured).protocol !== 'https:') {
    throw new Error('API_URL must use https in a production build.')
  }
  return configured
}

export function resolveConfig(file: ConfigFile | null, env: BuildEnv): AppConfig {
  const apiUrl = resolveApiUrl(pick(file?.api_url, env.VITE_API_URL), env.PROD)
  const oidcIssuerUrl = pick(file?.oidc_issuer_url, env.VITE_OIDC_ISSUER_URL) ?? ''
  const oidcClientId = pick(file?.oidc_client_id, env.VITE_OIDC_CLIENT_ID) ?? ''
  if (env.PROD && !(oidcIssuerUrl && oidcClientId)) {
    throw new Error('OIDC_ISSUER_URL and OIDC_CLIENT_ID are required in a production build.')
  }
  return { apiUrl, oidcIssuerUrl, oidcClientId }
}

async function readConfigFile(): Promise<ConfigFile | null> {
  try {
    const response = await fetch('/config.json', { cache: 'no-cache' })
    if (!response.ok) return null
    return (await response.json()) as ConfigFile
  } catch {
    return null
  }
}

let current: AppConfig | undefined

export async function loadAppConfig(): Promise<AppConfig> {
  current = resolveConfig(await readConfigFile(), import.meta.env)
  return current
}

// Falls back to the build environment when nothing loaded the file first,
// which is what tests and modules imported outside the app rely on.
export function appConfig(): AppConfig {
  current ??= resolveConfig(null, import.meta.env)
  return current
}
