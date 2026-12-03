import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const auth = vi.hoisted(() => ({
  getAccessToken: vi.fn<() => Promise<string | null>>(),
  signIn: vi.fn<(returnTo: string | null) => Promise<void>>(),
}))

vi.mock('@/lib/auth', () => auth)

import { ApiError } from './api-error'
import { api, request } from './http'

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } })

const fetchMock = vi.fn<typeof fetch>()

beforeEach(() => {
  vi.stubGlobal('fetch', fetchMock)
  vi.stubGlobal('window', { location: { pathname: '/orgs', search: '?a=1' } })
  auth.getAccessToken.mockResolvedValue('tok')
  auth.signIn.mockResolvedValue()
})

afterEach(() => {
  vi.unstubAllGlobals()
  vi.clearAllMocks()
  fetchMock.mockReset()
})

const lastCall = () => {
  const [url, init] = fetchMock.mock.calls.at(-1) as [string, RequestInit]
  return { url, init, headers: new Headers(init.headers) }
}

describe('request', () => {
  it('returns parsed JSON and sends the bearer token', async () => {
    fetchMock.mockResolvedValue(json({ id: 'a' }))
    await expect(request('get', '/organisations')).resolves.toEqual({ id: 'a' })
    const { url, init, headers } = lastCall()
    expect(url).toBe('http://localhost:7777/organisations')
    expect(init.method).toBe('GET')
    expect(headers.get('Authorization')).toBe('Bearer tok')
  })

  it('omits Authorization without a token', async () => {
    auth.getAccessToken.mockResolvedValue(null)
    fetchMock.mockResolvedValue(json({}))
    await request('get', '/x')
    expect(lastCall().headers.has('Authorization')).toBe(false)
  })

  it('returns undefined on 204', async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 204 }))
    await expect(request('delete', '/x')).resolves.toBeUndefined()
  })

  it('serializes body and query, skipping undefined', async () => {
    fetchMock.mockResolvedValue(json({}))
    await request('post', '/x', {
      body: { n: 1 },
      query: { q: 'a b', skip: undefined, t: ['1', '2'] },
    })
    const { url, init, headers } = lastCall()
    expect(url).toBe('http://localhost:7777/x?q=a+b&t=1&t=2')
    expect(init.body).toBe('{"n":1}')
    expect(headers.get('Content-Type')).toBe('application/json')
  })

  it('passes the abort signal', async () => {
    fetchMock.mockResolvedValue(json({}))
    const controller = new AbortController()
    await request('get', '/x', { signal: controller.signal })
    expect(lastCall().init.signal).toBe(controller.signal)
  })

  it('throws ApiError parsed from the API error body', async () => {
    fetchMock.mockResolvedValue(
      json({ code: 'E_NOT_FOUND', status: 404, message: 'organisation not found' }, 404)
    )
    const error = await request('get', '/x').catch((e: unknown) => e)
    expect(error).toBeInstanceOf(ApiError)
    expect(error).toMatchObject({
      status: 404,
      code: 'E_NOT_FOUND',
      message: 'organisation not found',
    })
  })

  it('falls back when the error body is not JSON', async () => {
    fetchMock.mockResolvedValue(new Response('boom', { status: 502 }))
    const error = await request('get', '/x').catch((e: unknown) => e)
    expect(error).toMatchObject({ status: 502, code: 'E_HTTP_502', message: 'boom' })
  })

  it('redirects to sign-in once on 401 and still throws', async () => {
    fetchMock.mockImplementation(async () =>
      json({ code: 'E_TOKEN_NOT_FOUND', status: 401, message: 'token not found' }, 401)
    )
    await expect(request('get', '/x')).rejects.toMatchObject({ status: 401 })
    await expect(request('get', '/y')).rejects.toMatchObject({ status: 401 })
    expect(auth.signIn).toHaveBeenCalledTimes(1)
    expect(auth.signIn).toHaveBeenCalledWith('/orgs?a=1')
  })
})

describe('api', () => {
  it('substitutes path params and sends query through the generated client', async () => {
    fetchMock.mockResolvedValue(json({ id: 'o1' }))
    await api.get('/organisations/{organisation_id}', { path: { organisation_id: 'o 1' } })
    expect(lastCall().url).toBe('http://localhost:7777/organisations/o%201')
  })
})
