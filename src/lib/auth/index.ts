import type { User } from 'oidc-client-ts'

import { appConfig } from '@/lib/config'
import { getSession, type SessionUser } from '@/store/session'

import { parseReturnTo } from './return-to'
import { userManager } from './user-manager'

const SIGN_IN_PATH = '/signin'

function toSessionUser(user: User): SessionUser {
  const { profile } = user
  const email = profile.email ?? ''
  const full = [profile.given_name, profile.family_name].filter(Boolean).join(' ')
  const name = profile.name ?? (full || (profile.preferred_username ?? email))
  const first = profile.given_name ?? (full ? '' : name)
  return { name, first, last: profile.family_name ?? '', email }
}

function publish(user: User | null) {
  getSession().setUser(user && !user.expired ? toSessionUser(user) : null)
}

userManager.events.addUserLoaded(publish)
userManager.events.addUserUnloaded(() => publish(null))
userManager.events.addSilentRenewError(() => {
  void userManager.removeUser()
})
userManager.events.addAccessTokenExpired(() => {
  void userManager.getUser().then(publish)
})

async function restore() {
  try {
    const user = await userManager.getUser()
    if (user && user.expired) {
      try {
        publish(await userManager.signinSilent())
      } catch {
        await userManager.removeUser()
      }
      return
    }
    publish(user)
  } catch {
    publish(null)
  }
}

export const authReady: Promise<void> = restore()

export const isSignedIn = (): boolean => getSession().signedIn

export const safeReturnTo = (value: string | null | undefined): string | null =>
  parseReturnTo(value, window.location.origin)

let renewing: Promise<boolean> | null = null

export function renewSession(): Promise<boolean> {
  renewing ??= userManager
    .signinSilent()
    .then((user) => {
      publish(user)
      return Boolean(user)
    })
    .catch(() => false)
    .finally(() => {
      renewing = null
    })
  return renewing
}

export async function signIn(returnTo: string | null) {
  await userManager.signinRedirect({ state: safeReturnTo(returnTo) ?? '/' })
}

// Without account_chooser_enabled on the realm, FerrisKey shows a plain sign-in.
export async function switchAccount() {
  const { pathname, search, hash } = window.location
  await userManager.signinRedirect({
    prompt: 'select_account',
    state: safeReturnTo(`${pathname}${search}${hash}`) ?? '/',
  })
}

async function completeSignIn(): Promise<string> {
  const user = await userManager.signinCallback()
  if (!user) throw new Error('No session returned by the identity provider')
  publish(user)
  return safeReturnTo(typeof user.state === 'string' ? user.state : null) ?? '/'
}

let completing: { url: string; returnTo: Promise<string> } | null = null

export function handleCallback(): Promise<string> {
  const url = window.location.href
  if (completing?.url !== url) completing = { url, returnTo: completeSignIn() }
  return completing.returnTo
}

async function endProviderSession(idToken: string | undefined) {
  const endpoint = await userManager.metadataService.getEndSessionEndpoint().catch(() => undefined)
  if (!endpoint) return
  const body = new URLSearchParams({ client_id: appConfig().oidcClientId })
  if (idToken) body.set('id_token_hint', idToken)
  await fetch(endpoint, { method: 'POST', body, credentials: 'include' }).catch(() => undefined)
}

export async function signOut() {
  const user = await userManager.getUser()
  await endProviderSession(user?.id_token)
  await userManager.removeUser()
  publish(null)
  window.location.assign(SIGN_IN_PATH)
}

export async function getAccessToken(): Promise<string | null> {
  const user = await userManager.getUser()
  return user && !user.expired ? user.access_token : null
}

export async function recoverFromCallbackFailure(error: unknown) {
  const detail = error instanceof Error ? `${error.name}: ${error.message}` : String(error)
  console.error(`[auth] sign-in callback failed (${detail})`)
  await userManager.removeUser().catch(() => undefined)
  await userManager.clearStaleState().catch(() => undefined)
  publish(null)
}
