import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const auth = vi.hoisted(() => ({
  getAccessToken: vi.fn<() => Promise<string | null>>(),
  renewSession: vi.fn<() => Promise<boolean>>(),
  signIn: vi.fn<(returnTo: string | null) => Promise<void>>(),
}))

vi.mock('@/lib/auth', () => auth)

import { ApiError } from './api-error'
import { api, request, resolvePath, send } from './http'

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } })

const fetchMock = vi.fn<typeof fetch>()
const assign = vi.fn<(href: string) => void>()
const store = new Map<string, string>()

beforeEach(() => {
  store.clear()
  vi.stubGlobal('fetch', fetchMock)
  vi.stubGlobal('window', {
    location: { pathname: '/orgs', search: '?a=1', assign },
    sessionStorage: {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => void store.set(key, value),
    },
  })
  auth.getAccessToken.mockResolvedValue('tok')
  auth.renewSession.mockResolvedValue(false)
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

  it('sends a file as it is, under its own content type', async () => {
    fetchMock.mockResolvedValue(json({}))
    const file = new Blob(['png'], { type: 'image/png' })
    await request('put', '/x/{id}/image', { path: { id: 'a' }, body: file })
    const { url, init, headers } = lastCall()
    expect(url).toBe('http://localhost:7777/x/a/image')
    expect(init.body).toBe(file)
    expect(headers.get('Content-Type')).toBe('image/png')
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

  it('shows the out of stock text for E_OFFER_OUT_OF_STOCK', async () => {
    fetchMock.mockResolvedValue(
      json(
        { code: 'E_OFFER_OUT_OF_STOCK', status: 409, message: 'offer free is out of stock' },
        409
      )
    )
    const error = await request('post', '/x').catch((e: unknown) => e)
    expect(error).toMatchObject({
      status: 409,
      code: 'E_OFFER_OUT_OF_STOCK',
      message: 'This offer is out of stock. Try again later or choose another offer.',
    })
  })

  it('shows the region text for E_REGION_NOT_BUILDABLE', async () => {
    fetchMock.mockResolvedValue(json({ code: 'E_REGION_NOT_BUILDABLE', message: 'nope' }, 422))
    const error = await request('post', '/x').catch((e: unknown) => e)
    expect(error).toMatchObject({
      code: 'E_REGION_NOT_BUILDABLE',
      message: 'The platform cannot build a cluster in this region yet. Choose another region.',
    })
  })

  it('falls back when the error body is not JSON', async () => {
    fetchMock.mockResolvedValue(new Response('boom', { status: 502 }))
    const error = await request('get', '/x').catch((e: unknown) => e)
    expect(error).toMatchObject({
      status: 502,
      code: 'E_HTTP_502',
      message: 'Request failed (502)',
    })
  })

  it('never leaks a raw HTML body and truncates a long JSON message', async () => {
    fetchMock.mockResolvedValueOnce(new Response('<html>secret stack</html>', { status: 500 }))
    const html = await request('get', '/x').catch((e: unknown) => e)
    expect((html as Error).message).toBe('Request failed (500)')
    fetchMock.mockResolvedValueOnce(json({ message: 'a'.repeat(1000) }, 400))
    const long = await request('get', '/x').catch((e: unknown) => e)
    expect((long as Error).message).toHaveLength(300)
  })

  it('throws before sending when the url is on a foreign origin', async () => {
    await expect(send('get', 'https://evil.example.com/x')).rejects.toThrow(/foreign origin/)
    expect(fetchMock).not.toHaveBeenCalled()
    expect(auth.getAccessToken).not.toHaveBeenCalled()
  })

  it('refreshes the session once on 401 and retries once', async () => {
    auth.renewSession.mockResolvedValue(true)
    fetchMock
      .mockResolvedValueOnce(json({ message: 'expired' }, 401))
      .mockResolvedValueOnce(json({ ok: true }))
    await expect(request('get', '/renewed')).resolves.toEqual({ ok: true })
    expect(auth.renewSession).toHaveBeenCalledTimes(1)
    expect(fetchMock).toHaveBeenCalledTimes(2)
    expect(auth.signIn).not.toHaveBeenCalled()
  })

  it('does not retry a second time when the retry is a 401 too', async () => {
    auth.renewSession.mockResolvedValue(true)
    fetchMock.mockImplementation(async () => json({ message: 'no' }, 401))
    await expect(request('get', '/still')).rejects.toMatchObject({ status: 401 })
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })

  it('redirects to sign-in once on 401 and still throws', async () => {
    vi.resetModules()
    const fresh = await import('./http')
    fetchMock.mockImplementation(async () =>
      json({ code: 'E_TOKEN_NOT_FOUND', status: 401, message: 'token not found' }, 401)
    )
    await expect(fresh.request('get', '/x')).rejects.toMatchObject({ status: 401 })
    await expect(fresh.request('get', '/y')).rejects.toMatchObject({ status: 401 })
    expect(auth.signIn).toHaveBeenCalledTimes(1)
    expect(auth.signIn).toHaveBeenCalledWith('/orgs?a=1')
  })
})

describe('sign-in loop breaker', () => {
  it('shows an error instead of redirecting again within 30 seconds', async () => {
    vi.resetModules()
    const fresh = await import('./http')
    store.set('autharie.signin-redirect-at', String(Date.now() - 5_000))
    fetchMock.mockImplementation(async () => json({ message: 'no' }, 401))
    await expect(fresh.request('get', '/x')).rejects.toMatchObject({ status: 401 })
    expect(auth.signIn).not.toHaveBeenCalled()
    expect(assign).toHaveBeenCalledWith('/signin?error=session_rejected')
  })

  it('redirects again once the window has passed', async () => {
    vi.resetModules()
    const fresh = await import('./http')
    store.set('autharie.signin-redirect-at', String(Date.now() - 60_000))
    fetchMock.mockImplementation(async () => json({ message: 'no' }, 401))
    await expect(fresh.request('get', '/x')).rejects.toMatchObject({ status: 401 })
    expect(auth.signIn).toHaveBeenCalledTimes(1)
    expect(assign).not.toHaveBeenCalled()
  })
})

describe('resolvePath', () => {
  it('encodes values', () => {
    expect(resolvePath('/a/{id}', { id: 'x y' })).toBe('/a/x%20y')
  })

  it.each([undefined, null, ''])('throws on %j', (value) => {
    expect(() => resolvePath('/a/{id}', { id: value })).toThrow(/Missing path parameter "id"/)
  })

  it('throws when params are absent', () => {
    expect(() => resolvePath('/a/{id}', undefined)).toThrow()
  })
})

describe('api', () => {
  it('substitutes path params and sends query through the generated client', async () => {
    fetchMock.mockResolvedValue(json({ id: 'o1' }))
    await api.get('/organisations/{organisation_id}', { path: { organisation_id: 'o 1' } })
    expect(lastCall().url).toBe('http://localhost:7777/organisations/o%201')
  })
})
