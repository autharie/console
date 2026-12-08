import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import {
  pickThemeFields,
  liveOf,
  pickTheme,
  themeFromTokens,
  type ThemeFields,
} from '@/domain/auth-pages/adapters/theme'
import { DEFAULT_THEME } from '@/domain/auth-pages/data/theme'
import type { AuthTheme, ThemeSnapshot } from '@/domain/auth-pages/types'

import * as db from './mock/auth-pages.db'
import {
  apiScopeOf,
  fetchThemes,
  publishThemeFields,
  themeKeys,
  useBrandingScope,
} from './branding.themes'

export const authPagesKeys = { all: themeKeys.authPages }

const THEME_POLL_MS = 3000

const touched = (state: ThemeSnapshot): ThemeSnapshot['live'] =>
  state.live === 'live' ? 'changed' : state.live

export const useAuthTheme = () => {
  const scope = useBrandingScope()
  const api = apiScopeOf(scope)
  return useQuery({
    queryKey: [...authPagesKeys.all, scope.key, scope.realm],
    enabled: !scope.loading,
    queryFn: async ({ signal }): Promise<ThemeSnapshot> => {
      if (!api) return { ...(await db.getTheme()), syncing: false, failure: null }
      const [local, themes] = await Promise.all([db.getLocal(), fetchThemes(api, signal)])
      const target = pickTheme(themes.data)
      const base = themeFromTokens(target?.tokens ?? {}, {
        ...DEFAULT_THEME,
        font: local.theme.font,
        mode: local.theme.mode,
      })
      const dirty = db.getDraft(scope.key)
      const status = liveOf(target, themes.state)
      const live = Object.keys(dirty).length && status.live === 'live' ? 'changed' : status.live
      return {
        theme: { ...base, ...dirty },
        live,
        syncing: status.syncing,
        failure: status.failure,
      }
    },
    refetchInterval: (query) => (query.state.data?.syncing ? THEME_POLL_MS : false),
  })
}

export const useUpdateTheme = () => {
  const client = useQueryClient()
  const scope = useBrandingScope()
  const api = apiScopeOf(scope)
  const key = [...authPagesKeys.all, scope.key, scope.realm]
  return useMutation({
    mutationFn: (patch: Partial<AuthTheme>) =>
      api ? db.patchDraft(scope.key, patch) : db.patchTheme(patch),
    onMutate: async (patch) => {
      await client.cancelQueries({ queryKey: key })
      const previous = client.getQueryData<ThemeSnapshot>(key)
      client.setQueryData<ThemeSnapshot>(key, (state) =>
        state ? { ...state, theme: { ...state.theme, ...patch }, live: touched(state) } : state
      )
      return { previous }
    },
    onError: (_error, _patch, context) => {
      if (context?.previous) client.setQueryData(key, context.previous)
    },
    onSettled: () => client.invalidateQueries({ queryKey: key }),
  })
}

export const usePublishTheme = () => {
  const client = useQueryClient()
  const scope = useBrandingScope()
  const api = apiScopeOf(scope)
  return useMutation({
    mutationFn: async () => {
      if (!api) return db.publishTheme()
      const state = client.getQueryData<ThemeSnapshot>([
        ...authPagesKeys.all,
        scope.key,
        scope.realm,
      ])
      const full: Partial<ThemeFields> = state ? pickThemeFields(state.theme) : {}
      await publishThemeFields(api, db.getDraft(scope.key), full)
      db.clearDraft(scope.key)
      return null
    },
    onMutate: async () => {
      const key = [...authPagesKeys.all, scope.key, scope.realm]
      await client.cancelQueries({ queryKey: key })
      client.setQueryData<ThemeSnapshot>(key, (state) =>
        state ? { ...state, live: 'live' } : state
      )
    },
    onSettled: () =>
      Promise.all([
        client.invalidateQueries({ queryKey: authPagesKeys.all }),
        client.invalidateQueries({ queryKey: themeKeys.login }),
      ]),
  })
}

export const useDiscardTheme = () => {
  const client = useQueryClient()
  const scope = useBrandingScope()
  return useMutation({
    mutationFn: async () => db.clearDraft(scope.key),
    onSettled: () => client.invalidateQueries({ queryKey: authPagesKeys.all }),
  })
}
