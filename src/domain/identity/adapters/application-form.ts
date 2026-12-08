import type { Schemas } from '@/api/api.client'

import { applicationType } from './application'

export type ApplicationKind = Schemas.ApplicationKindBody

export const MAX_NAME = 100
export const MAX_ENTRIES = 10
export const MAX_URI = 2048

export const APPLICATION_KIND_OPTIONS: ReadonlyArray<{
  value: ApplicationKind
  label: string
  hint: string
}> = [
  { value: 'spa', label: 'Single-page app', hint: 'React, Vue, Svelte' },
  { value: 'web', label: 'Web server', hint: 'Next.js, Rails, Axum' },
  { value: 'native', label: 'Native', hint: 'iOS, Android, desktop' },
  { value: 'm2m', label: 'Machine to machine', hint: 'Services and CI jobs' },
]

export const isMachine = (kind: ApplicationKind) => kind === 'm2m'

export const isConfidential = (kind: ApplicationKind) => kind === 'web' || kind === 'm2m'

function hasControl(value: string): boolean {
  for (const char of value) {
    const code = char.charCodeAt(0)
    if (code < 32 || code === 127) return true
  }
  return false
}

function isLoopback(hostname: string): boolean {
  return hostname === 'localhost' || hostname === '[::1]' || /^127(\.\d{1,3}){3}$/.test(hostname)
}

function parsed(value: string): URL | null {
  try {
    return new URL(value)
  } catch {
    return null
  }
}

export function isRedirectUri(value: string, kind: ApplicationKind): boolean {
  if (value.length === 0 || value.length > MAX_URI) return false
  if (hasControl(value) || /\s/.test(value) || value.includes('#')) return false
  const match = /^([a-z][a-z0-9+.-]*):(.+)$/i.exec(value)
  if (!match) return false
  const scheme = match[1].toLowerCase()
  if (scheme === 'https' || scheme === 'http') {
    const url = parsed(value)
    if (!url || !value.slice(scheme.length).startsWith('://') || url.hostname === '') return false
    return scheme === 'https' || isLoopback(url.hostname)
  }
  return kind === 'native'
}

export function isWebOrigin(value: string): boolean {
  if (value.length === 0 || value.length > MAX_URI) return false
  if (!/^https?:\/\/[^\s/?#@]+$/i.test(value)) return false
  const url = parsed(value)
  if (!url || url.hostname === '') return false
  return url.protocol === 'https:' || isLoopback(url.hostname)
}

export function splitLines(text: string): string[] {
  const seen = new Set<string>()
  const lines: string[] = []
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim()
    if (line && !seen.has(line)) {
      seen.add(line)
      lines.push(line)
    }
  }
  return lines
}

export type ApplicationFormErrors = Record<string, string>

export function nameError(name: string): string | null {
  const trimmed = name.trim()
  if (!trimmed) return 'Give the application a name'
  if (trimmed.length > MAX_NAME) return `The name is at most ${MAX_NAME} characters`
  if (hasControl(trimmed)) return 'The name cannot contain control characters'
  return null
}

function redirectsError(kind: ApplicationKind, uris: readonly string[]): string | null {
  if (isMachine(kind)) return null
  if (uris.length === 0) return 'Add at least one redirect URI'
  if (uris.length > MAX_ENTRIES) return `At most ${MAX_ENTRIES} redirect URIs`
  const bad = uris.find((uri) => !isRedirectUri(uri, kind))
  if (!bad) return null
  return kind === 'native'
    ? `${bad} is not valid. Use https://, http://localhost or a custom scheme like app://callback.`
    : `${bad} is not valid. Use https://, or http://localhost for local development.`
}

function originsError(kind: ApplicationKind, origins: readonly string[]): string | null {
  if (isMachine(kind) || origins.length === 0) return null
  if (origins.length > MAX_ENTRIES) return `At most ${MAX_ENTRIES} web origins`
  const bad = origins.find((origin) => !isWebOrigin(origin))
  return bad
    ? `${bad} is not valid. Use scheme://host[:port] with nothing after, over https.`
    : null
}

export type NewApplicationForm = {
  name: string
  kind: ApplicationKind
  redirects: string
  origins: string
}

export function validateNewApplication(form: NewApplicationForm): ApplicationFormErrors {
  const errors: ApplicationFormErrors = {}
  const name = nameError(form.name)
  if (name) errors.name = name
  const redirects = redirectsError(form.kind, splitLines(form.redirects))
  if (redirects) errors.redirects = redirects
  const origins = originsError(form.kind, splitLines(form.origins))
  if (origins) errors.origins = origins
  return errors
}

export type EditApplicationForm = { name: string; kind: ApplicationKind; redirects: string }

export function validateEditApplication(form: EditApplicationForm): ApplicationFormErrors {
  const errors: ApplicationFormErrors = {}
  const name = nameError(form.name)
  if (name) errors.name = name
  const redirects = redirectsError(form.kind, splitLines(form.redirects))
  if (redirects) errors.redirects = redirects
  return errors
}

export type ApplicationValues = { name: string; enabled: boolean; redirectUris: readonly string[] }

export type ApplicationChanges = { name?: string; enabled?: boolean; redirectUris?: string[] }

function sameSet(a: readonly string[], b: readonly string[]): boolean {
  if (a.length !== b.length) return false
  const left = new Set(a)
  return b.every((entry) => left.has(entry))
}

export function applicationChanges(
  original: ApplicationValues,
  next: ApplicationValues
): ApplicationChanges {
  const changes: ApplicationChanges = {}
  const name = next.name.trim()
  if (name !== original.name.trim()) changes.name = name
  if (next.enabled !== original.enabled) changes.enabled = next.enabled
  if (!sameSet(original.redirectUris, next.redirectUris)) {
    changes.redirectUris = [...next.redirectUris]
  }
  return changes
}

export const hasChanges = (changes: ApplicationChanges) => Object.keys(changes).length > 0

const MACHINE_TYPE = applicationType({ serviceAccountEnabled: true, publicClient: false })
const PUBLIC_TYPE = applicationType({ serviceAccountEnabled: false, publicClient: true })

export function editKind(type: string, redirectUris: readonly string[]): ApplicationKind {
  if (type === MACHINE_TYPE) return 'm2m'
  if (type !== PUBLIC_TYPE) return 'web'
  return redirectUris.some((uri) => !/^https?:\/\//i.test(uri)) ? 'native' : 'spa'
}
