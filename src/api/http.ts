import { getAccessToken, signIn } from '@/lib/auth'

import { createApiClient, type EndpointParameters, type Method } from './api.client'
import { parseApiError } from './api-error'

export { ApiError, isApiError } from './api-error'

export const API_URL: string = import.meta.env.VITE_API_URL || 'http://localhost:7777'

export type RequestOptions = EndpointParameters & { signal?: AbortSignal }

let signInStarted = false

function resolvePath(path: string, params: Record<string, unknown> | undefined): string {
  return path.replace(/\{([^}]+)\}/g, (_, key: string) => encodeURIComponent(String(params?.[key])))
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

function redirectToSignIn() {
  if (signInStarted) return
  signInStarted = true
  const here = `${window.location.pathname}${window.location.search}`
  void signIn(here).catch(() => {
    signInStarted = false
  })
}

export async function send(
  method: Method,
  url: string,
  options: RequestOptions = {}
): Promise<Response> {
  const headers = new Headers({ Accept: 'application/json' })
  for (const [key, value] of Object.entries(options.header ?? {})) {
    if (value !== undefined && value !== null) headers.set(key, String(value))
  }
  const token = await getAccessToken()
  if (token) headers.set('Authorization', `Bearer ${token}`)

  const hasBody = options.body !== undefined
  if (hasBody) headers.set('Content-Type', 'application/json')

  const response = await fetch(appendQuery(resolvePath(url, options.path), options.query), {
    method: method.toUpperCase(),
    headers,
    body: hasBody ? JSON.stringify(options.body) : undefined,
    signal: options.signal,
  })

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
