import { useSyncExternalStore } from 'react'

import { pickThemeFields, type ThemeFields } from '../../adapters/theme'
import { DEFAULT_THEME } from '../../data/theme'
import type { Look } from '../../model/themes'
import type { AuthTheme } from '../../types'

type Draft = Partial<ThemeFields>

type Store = { look: Look; drafts: Readonly<Record<string, Draft>> }

const EMPTY: Draft = {}

let store: Store = { look: { font: DEFAULT_THEME.font, mode: DEFAULT_THEME.mode }, drafts: {} }

const listeners = new Set<() => void>()

function emit(next: Store) {
  store = next
  listeners.forEach((listener) => listener())
}

const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

type RealmIds = { deploymentId: string; realmId: string }

export const draftKey = (ids: RealmIds, themeId: string) =>
  `${ids.deploymentId}/${ids.realmId}/${themeId}`

export const lookOf = (): Look => store.look

export const draftOf = (key: string): Draft => store.drafts[key] ?? EMPTY

export const setLook = (patch: Partial<Look>) =>
  emit({ ...store, look: { ...store.look, ...patch } })

export function patchDraft(key: string, patch: Partial<AuthTheme>) {
  const look: Partial<Look> = {}
  if (patch.font !== undefined) look.font = patch.font
  if (patch.mode !== undefined) look.mode = patch.mode
  const fields = pickThemeFields(patch)
  emit({
    look: { ...store.look, ...look },
    drafts: Object.keys(fields).length
      ? { ...store.drafts, [key]: { ...draftOf(key), ...fields } }
      : store.drafts,
  })
}

export const clearDraft = (key: string) =>
  emit({
    ...store,
    drafts: Object.fromEntries(Object.entries(store.drafts).filter(([held]) => held !== key)),
  })

export const useLook = (): Look => useSyncExternalStore(subscribe, lookOf, lookOf)

export function useDraft(key: string): Draft {
  const read = () => draftOf(key)
  return useSyncExternalStore(subscribe, read, read)
}
