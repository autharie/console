import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const manager = vi.hoisted(() => ({
  signinRedirect: vi.fn<(args: unknown) => Promise<void>>(),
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

const location = { origin: 'https://app.autharie.fr', pathname: '/', search: '', hash: '' }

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
