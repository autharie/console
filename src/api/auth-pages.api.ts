import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import {
  pickThemeFields,
  liveOf,
  pickTheme,
  themeFromTokens,
  type ThemeFields,
} from '@/domain/auth-pages/adapters/theme'
import { DEFAULT_THEME } from '@/domain/auth-pages/data/theme'
import { toFerriskey } from '@/domain/auth-pages/adapters/ferriskey-tree'
import {
  parseLoadedPage,
  parsePageList,
  parseSavedPage,
  type LoadedPage,
  type PageSummary,
} from '@/domain/auth-pages/adapters/page-document'
import { seedDoc } from '@/domain/auth-pages/model/seed'
import type { AuthTheme, PageDoc, PageTypeId, ThemeSnapshot } from '@/domain/auth-pages/types'

import * as db from './mock/auth-pages.db'
import {
  apiScopeOf,
  fetchThemes,
  publishThemeFields,
  themeKeys,
  useBrandingScope,
} from './branding.themes'
import { requireRealm, runIam, useRealmName, useScope } from './identity.api'

const pagesRoot = ['auth-pages', 'pages'] as const

export const authPagesKeys = {
  all: themeKeys.authPages,
  pages: pagesRoot,
  list: (deploymentId: string, realm: string) =>
    [...pagesRoot, 'list', deploymentId, realm] as const,
  doc: (deploymentId: string, realm: string, pageType: string) =>
    [...pagesRoot, 'doc', deploymentId, realm, pageType] as const,
}

const PAGE_READS = {
  staleTime: 60_000,
  refetchOnWindowFocus: false,
  refetchOnReconnect: false,
  retry: false,
} as const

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

export function useAuthPageList() {
  const scope = useScope()
  const realm = useRealmName()
  const listed = useQuery({
    queryKey: authPagesKeys.list(scope.deploymentId, realm.name ?? ''),
    queryFn: ({ signal }) =>
      runIam(scope, requireRealm(realm.name), { type: 'portal_pages.list' }, parsePageList, signal),
    enabled: Boolean(scope.orgId && scope.deploymentId && realm.name),
    ...PAGE_READS,
  })
  return {
    data: listed.data,
    isLoading: realm.isLoading || listed.isLoading,
    error: realm.error ?? listed.error,
    refetch: () => listed.refetch(),
  }
}

export function useAuthPageDoc(pageType: PageTypeId | undefined) {
  const scope = useScope()
  const realm = useRealmName()
  const loaded = useQuery({
    queryKey: authPagesKeys.doc(scope.deploymentId, realm.name ?? '', pageType ?? ''),
    queryFn: ({ signal }) =>
      runIam(
        scope,
        requireRealm(realm.name),
        { type: 'portal_pages.get', page_type: pageType ?? '' },
        parseLoadedPage,
        signal
      ),
    enabled: Boolean(pageType && scope.orgId && scope.deploymentId && realm.name),
    ...PAGE_READS,
  })
  return {
    data: loaded.data,
    isLoading: realm.isLoading || loaded.isLoading,
    error: realm.error ?? loaded.error,
    refetch: () => loaded.refetch(),
  }
}

const markCustomised = (
  pages: PageSummary[] | undefined,
  pageType: PageTypeId,
  customised: boolean
): PageSummary[] | undefined =>
  pages?.map((page) => (page.pageType === pageType ? { ...page, customised } : page))

export function useSaveAuthPage() {
  const client = useQueryClient()
  const scope = useScope()
  const realm = useRealmName()
  return useMutation({
    mutationFn: (vars: { pageType: PageTypeId; document: PageDoc }) =>
      runIam(
        scope,
        requireRealm(realm.name),
        {
          type: 'portal_pages.put',
          page_type: vars.pageType,
          tree: toFerriskey(vars.document.tree),
        },
        parseSavedPage
      ),
    onSuccess: (_, vars) => {
      const customised = vars.document.tree.length > 0
      client.setQueryData<LoadedPage>(
        authPagesKeys.doc(scope.deploymentId, realm.name ?? '', vars.pageType),
        { pageType: vars.pageType, document: vars.document, customised }
      )
      client.setQueryData<PageSummary[]>(
        authPagesKeys.list(scope.deploymentId, realm.name ?? ''),
        (pages) => markCustomised(pages, vars.pageType, customised)
      )
    },
  })
}

export function useResetAuthPage() {
  const client = useQueryClient()
  const scope = useScope()
  const realm = useRealmName()
  return useMutation({
    mutationFn: async (pageType: PageTypeId): Promise<LoadedPage> => {
      const document = seedDoc(pageType)
      await runIam(
        scope,
        requireRealm(realm.name),
        { type: 'portal_pages.put', page_type: pageType, tree: toFerriskey(document.tree) },
        parseSavedPage
      )
      return { pageType, document, customised: true }
    },
    onSuccess: (page) => {
      client.setQueryData<LoadedPage>(
        authPagesKeys.doc(scope.deploymentId, realm.name ?? '', page.pageType),
        page
      )
      return client.invalidateQueries({
        queryKey: authPagesKeys.list(scope.deploymentId, realm.name ?? ''),
      })
    },
  })
}
