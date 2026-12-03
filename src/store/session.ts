import { useSyncExternalStore } from 'react'

import type { ThemeChoice } from '@/components/theme-options'

export const THEME_STORAGE_KEY = 'autharie-ui-theme'

export type Behalf = {
  name: string
  organisationId: string
  temporaryOrg: boolean
}

type SessionData = {
  mode: ThemeChoice
  behalf: Behalf | null
  signedIn: boolean
}

type SessionSetters = {
  setMode: (mode: ThemeChoice) => void
  setBehalf: (behalf: Behalf | null) => void
  setSignedIn: (signedIn: boolean) => void
}

export type Session = SessionData & SessionSetters

function readMode(): ThemeChoice {
  const stored =
    typeof localStorage === 'undefined' ? null : localStorage.getItem(THEME_STORAGE_KEY)
  return stored === 'light' || stored === 'dark' || stored === 'system' ? stored : 'system'
}

let data: SessionData = { mode: readMode(), behalf: null, signedIn: true }

const listeners = new Set<() => void>()

const setters: SessionSetters = {
  setMode: (mode) => patch({ mode }),
  setBehalf: (behalf) => patch({ behalf }),
  setSignedIn: (signedIn) => patch({ signedIn }),
}

let snapshot: Session = { ...data, ...setters }

function patch(next: Partial<SessionData>) {
  data = { ...data, ...next }
  snapshot = { ...data, ...setters }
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
