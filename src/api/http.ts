import { getAccessToken, renewSession, signIn } from '@/lib/auth'
import { signInErrorHref } from '@/lib/auth/sign-in-error'

import { createApiClient, type EndpointParameters, type Method } from './api.client'
import { parseApiError } from './api-error'

export { ApiError, isApiError } from './api-error'

const DEV_API_URL = 'http://localhost:7777'

export function resolveApiUrl(env: { PROD: boolean; VITE_API_URL?: string }): string {
  const configured = env.VITE_API_URL?.trim()
  if (!env.PROD) return configured || DEV_API_URL
  if (!configured) throw new Error('VITE_API_URL is required in a production build.')
  if (new URL(configured).protocol !== 'https:') {
    throw new Error('VITE_API_URL must use https in a production build.')
  }
  return configured
}

export const API_URL: string = resolveApiUrl(import.meta.env)

export type RequestOptions = EndpointParameters & { signal?: AbortSignal }

const REDIRECT_KEY = 'autharie.signin-redirect-at'
const REDIRECT_LOOP_MS = 30_000

let signInStarted = false

export function resolvePath(path: string, params: Record<string, unknown> | undefined): string {
  return path.replace(/\{([^}]+)\}/g, (_, key: string) => {
    const value = params?.[key]
    if (value === undefined || value === null || value === '') {
      throw new Error(`Missing path parameter "${key}" for ${path}`)
    }
    return encodeURIComponent(String(value))
  })
}

function appendQuery(url: string, query: Record<string, unknown> | undefined): string {
  if (!query) return url
  const search = new URLSearchParams()
  for (const [key, value] of Object.entries(query)) {
    if (value === undefined || value === null) continue
    if (Array.isArray(value)) value.forEach((item) => search.append(key, String(item)))
    else search.append(key, String(value))
  }
  const serialized = search.toString()
  if (!serialized) return url
  return `${url}${url.includes('?') ? '&' : '?'}${serialized}`
}

function redirectedRecently(): boolean {
  try {
    const at = Number(window.sessionStorage.getItem(REDIRECT_KEY))
    return at > 0 && Date.now() - at < REDIRECT_LOOP_MS
  } catch {
    return false
  }
}

function markRedirect() {
  try {
    window.sessionStorage.setItem(REDIRECT_KEY, String(Date.now()))
  } catch {
    return
  }
}

function redirectToSignIn() {
  if (signInStarted) return
  signInStarted = true
  if (redirectedRecently()) {
    window.location.assign(signInErrorHref('session_rejected'))
    return
  }
  markRedirect()
  const here = `${window.location.pathname}${window.location.search}`
  void signIn(here).catch(() => {
    signInStarted = false
  })
}

function sameOrigin(target: string): boolean {
  return new URL(target).origin === new URL(API_URL).origin
}

export async function send(
  method: Method,
  url: string,
  options: RequestOptions = {}
): Promise<Response> {
  const target = appendQuery(resolvePath(url, options.path), options.query)
  if (!sameOrigin(target)) throw new Error('Refusing to send credentials to a foreign origin.')

  const hasBody = options.body !== undefined
  const attempt = async () => {
    const headers = new Headers({ Accept: 'application/json' })
    for (const [key, value] of Object.entries(options.header ?? {})) {
      if (value !== undefined && value !== null) headers.set(key, String(value))
    }
    const token = await getAccessToken()
    if (token) headers.set('Authorization', `Bearer ${token}`)
    if (hasBody) headers.set('Content-Type', 'application/json')
    return fetch(target, {
      method: method.toUpperCase(),
      headers,
      body: hasBody ? JSON.stringify(options.body) : undefined,
      signal: options.signal,
    })
  }

  let response = await attempt()
  if (response.status === 401 && (await renewSession())) response = await attempt()

  if (response.ok) return response
  if (response.status === 401) redirectToSignIn()
  throw await parseApiError(response)
}

export async function request<T>(
  method: Method,
  path: string,
  options: RequestOptions = {}
): Promise<T> {
  const response = await send(method, `${API_URL}${path}`, options)
  if (response.status === 204) return undefined as T
  const text = await response.text()
  if (!text) return undefined as T
  return JSON.parse(text) as T
}

export const createApi = (signal?: AbortSignal) =>
  createApiClient(
    (method, url, parameters) => send(method, url, { ...parameters, signal }),
    API_URL
  )

export const api = createApi()
