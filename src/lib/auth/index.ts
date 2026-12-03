import type { User } from 'oidc-client-ts'

import { getSession, type SessionUser } from '@/store/session'

import { CALLBACK_PATH, userManager } from './user-manager'

const SIGN_IN_PATH = '/signin'

function toSessionUser(user: User): SessionUser {
  const { profile } = user
  const email = profile.email ?? ''
  const full = [profile.given_name, profile.family_name].filter(Boolean).join(' ')
  const name = profile.name ?? (full || (profile.preferred_username ?? email))
  return { name, email }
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

export function safeReturnTo(value: string | null | undefined): string | null {
  if (!value || !value.startsWith('/') || value.startsWith('//')) return null
  if (value.startsWith(SIGN_IN_PATH) || value.startsWith(CALLBACK_PATH)) return null
  return value
}

export async function signIn(returnTo: string | null) {
  await userManager.signinRedirect({ state: safeReturnTo(returnTo) ?? '/' })
}

export async function handleCallback(): Promise<string> {
  const user = await userManager.signinCallback()
  if (!user) throw new Error('No session returned by the identity provider')
  publish(user)
  return safeReturnTo(typeof user.state === 'string' ? user.state : null) ?? '/'
}

async function endProviderSession(idToken: string | undefined) {
  const endpoint = await userManager.metadataService.getEndSessionEndpoint().catch(() => undefined)
  if (!endpoint) return
  const body = new URLSearchParams({ client_id: import.meta.env.VITE_OIDC_CLIENT_ID })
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
