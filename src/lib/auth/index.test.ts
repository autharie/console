import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const manager = vi.hoisted(() => ({
  signinRedirect: vi.fn<(args: unknown) => Promise<void>>(),
  signinCallback: vi.fn<() => Promise<unknown>>(),
  getUser: vi.fn(() => Promise.resolve(null)),
  events: {
    addUserLoaded: vi.fn(),
    addUserUnloaded: vi.fn(),
    addSilentRenewError: vi.fn(),
    addAccessTokenExpired: vi.fn(),
  },
}))

vi.mock('./user-manager', () => ({ userManager: manager }))
vi.mock('@/lib/config', () => ({ appConfig: () => ({ oidcClientId: 'console' }) }))
vi.mock('@/store/session', () => ({
  getSession: () => ({ setUser: vi.fn(), signedIn: false }),
}))

const location = {
  origin: 'https://app.autharie.fr',
  href: 'https://app.autharie.fr/',
  pathname: '/',
  search: '',
  hash: '',
}

beforeEach(() => {
  vi.stubGlobal('window', { location })
  manager.signinRedirect.mockResolvedValue()
})

afterEach(() => {
  vi.unstubAllGlobals()
  vi.clearAllMocks()
})

describe('switchAccount', () => {
  it('asks the identity provider for its account chooser and comes back to the current page', async () => {
    Object.assign(location, {
      pathname: '/o/acme/deployments',
      search: '?tab=realms',
      hash: '#top',
    })
    const { switchAccount } = await import('./index')

    await switchAccount()

    expect(manager.signinRedirect).toHaveBeenCalledWith({
      prompt: 'select_account',
      state: '/o/acme/deployments?tab=realms#top',
    })
  })

  it('comes back to the home page from a page it must not return to', async () => {
    Object.assign(location, { pathname: '/callback', search: '?code=x', hash: '' })
    const { switchAccount } = await import('./index')

    await switchAccount()

    expect(manager.signinRedirect).toHaveBeenCalledWith({ prompt: 'select_account', state: '/' })
  })
})

describe('handleCallback', () => {
  const consumedOnce = () => {
    let consumed = false
    manager.signinCallback.mockImplementation(async () => {
      if (consumed) throw new Error('No matching state found in storage')
      consumed = true
      await Promise.resolve()
      return { profile: { email: 'ada@acme.test' }, expired: false, state: '/o/acme/overview' }
    })
  }

  it('exchanges the code once when the callback page asks twice', async () => {
    Object.assign(location, {
      href: 'https://app.autharie.fr/callback?code=one&state=s1',
      pathname: '/callback',
      search: '?code=one&state=s1',
      hash: '',
    })
    consumedOnce()
    const { handleCallback } = await import('./index')

    const answers = await Promise.all([handleCallback(), handleCallback()])

    expect(answers).toEqual(['/o/acme/overview', '/o/acme/overview'])
    expect(manager.signinCallback).toHaveBeenCalledTimes(1)
  })

  it('exchanges the code of a later sign-in again', async () => {
    const { handleCallback } = await import('./index')
    Object.assign(location, { href: 'https://app.autharie.fr/callback?code=two&state=s2' })
    consumedOnce()
    await handleCallback()
    Object.assign(location, { href: 'https://app.autharie.fr/callback?code=three&state=s3' })
    consumedOnce()

    await expect(handleCallback()).resolves.toBe('/o/acme/overview')
    expect(manager.signinCallback).toHaveBeenCalledTimes(2)
  })
})
