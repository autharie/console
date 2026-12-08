import { useSyncExternalStore } from 'react'

import type { ThemeChoice } from '@/components/theme-options'

export const THEME_STORAGE_KEY = 'autharie-ui-theme'

export type Behalf = {
  name: string
  organisationId: string
  temporaryOrg: boolean
}

export type SessionUser = {
  name: string
  first: string
  last: string
  email: string
}

type SessionData = {
  mode: ThemeChoice
  behalf: Behalf | null
  user: SessionUser | null
}

type SessionSetters = {
  setMode: (mode: ThemeChoice) => void
  setBehalf: (behalf: Behalf | null) => void
  setUser: (user: SessionUser | null) => void
}

export type Session = SessionData & SessionSetters & { signedIn: boolean }

function readMode(): ThemeChoice {
  const stored =
    typeof localStorage === 'undefined' ? null : localStorage.getItem(THEME_STORAGE_KEY)
  return stored === 'light' || stored === 'dark' || stored === 'system' ? stored : 'system'
}

let data: SessionData = { mode: readMode(), behalf: null, user: null }

const listeners = new Set<() => void>()

const setters: SessionSetters = {
  setMode: (mode) => patch({ mode }),
  setBehalf: (behalf) => patch({ behalf }),
  setUser: (user) => patch({ user }),
}

const build = (): Session => ({ ...data, ...setters, signedIn: data.user !== null })

let snapshot: Session = build()

function patch(next: Partial<SessionData>) {
  data = { ...data, ...next }
  snapshot = build()
  listeners.forEach((l) => l())
}

const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export const getSession = (): Session => snapshot

export const useSession = (): Session => useSyncExternalStore(subscribe, getSession, getSession)
