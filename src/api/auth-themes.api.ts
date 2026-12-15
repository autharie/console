import { skipToken, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import {
  parseLoadedPage,
  parseSavedPage,
  type LoadedPage,
} from '@/domain/auth-pages/adapters/page-document'
import {
  packPageEntries,
  packView,
  packWithPage,
  parseThemePack,
  type ThemePack,
} from '@/domain/auth-pages/adapters/theme-pack'
import {
  parseDeactivated,
  parseThemeList,
  parseThemeRef,
} from '@/domain/auth-pages/adapters/theme-list'
import {
  activateOperation,
  appearanceOperation,
  createOperation,
  deactivateOperation,
  deleteOperation,
  listOperation,
  mergeTokens,
  pageGetOperation,
  pagePutOperation,
  renameOperation,
  themeGetOperation,
  type AppearancePatch,
  type ThemeOperation,
} from '@/domain/auth-pages/adapters/theme-request'
import { seedDoc } from '@/domain/auth-pages/model/seed'
import {
  createdSummary,
  findTheme,
  withCreated,
  withLive,
  withPage,
  withRenamed,
  withTokens,
  withoutTheme,
  type NewTheme,
} from '@/domain/auth-pages/model/themes'
import type { PageDoc, PageTypeId, ThemeList } from '@/domain/auth-pages/types'

import type { Schemas } from './api.client'
import { requireRealm, runIam, useRealmName, useScope } from './identity.api'

const root = ['auth-themes'] as const

export const authThemesKeys = {
  all: root,
  list: (deploymentId: string, realm: string) => [...root, 'list', deploymentId, realm] as const,
  pages: (deploymentId: string, realm: string, themeId: string) =>
    [...root, 'pages', deploymentId, realm, themeId] as const,
  page: (deploymentId: string, realm: string, themeId: string, pageType: string) =>
    [...root, 'pages', deploymentId, realm, themeId, pageType] as const,
  pack: (deploymentId: string, realm: string, themeId: string) =>
    [...root, 'pages', deploymentId, realm, themeId, 'pack'] as const,
}

const READS = {
  staleTime: 60_000,
  refetchOnWindowFocus: false,
  refetchOnReconnect: false,
  retry: false,
} as const

type Scope = ReturnType<typeof useScope>

const send = <T>(
  scope: Scope,
  realm: string | undefined,
  operation: ThemeOperation,
  parse: (value: unknown) => T,
  signal?: AbortSignal
) => runIam(scope, requireRealm(realm), operation as Schemas.IamOperationBody, parse, signal)

function useThemeScope() {
  const scope = useScope()
  const realm = useRealmName()
  const name = realm.name ?? ''
  return {
    scope,
    realm,
    listKey: authThemesKeys.list(scope.deploymentId, name),
    pagesKey: (themeId: string) => authThemesKeys.pages(scope.deploymentId, name, themeId),
    packKey: (themeId: string) => authThemesKeys.pack(scope.deploymentId, name, themeId),
    pageKey: (themeId: string, pageType: string) =>
      authThemesKeys.page(scope.deploymentId, name, themeId, pageType),
  }
}

export function useThemes() {
  const { scope, realm, listKey } = useThemeScope()
  const listed = useQuery({
    queryKey: listKey,
    queryFn: ({ signal }) => send(scope, realm.name, listOperation(), parseThemeList, signal),
    enabled: Boolean(scope.orgId && scope.deploymentId && realm.name),
    ...READS,
  })
  return {
    data: listed.data,
    isLoading: realm.isLoading || listed.isLoading,
    error: realm.error ?? listed.error,
    refetch: () => listed.refetch(),
  }
}

export function useCreateTheme() {
  const client = useQueryClient()
  const { scope, realm, listKey } = useThemeScope()
  return useMutation({
    mutationFn: (theme: NewTheme) => send(scope, realm.name, createOperation(theme), parseThemeRef),
    onSuccess: (id, theme) => {
      client.setQueryData<ThemeList>(
        listKey,
        (list) => list && withCreated(list, createdSummary(id, theme))
      )
      void client.invalidateQueries({ queryKey: listKey })
    },
  })
}

export function useRenameTheme() {
  const client = useQueryClient()
  const { scope, realm, listKey } = useThemeScope()
  return useMutation({
    mutationFn: (vars: { themeId: string; name: string }) =>
      send(scope, realm.name, renameOperation(vars.themeId, vars.name), parseThemeRef),
    onSuccess: (_, vars) => {
      client.setQueryData<ThemeList>(
        listKey,
        (list) => list && withRenamed(list, vars.themeId, vars.name)
      )
      void client.invalidateQueries({ queryKey: listKey })
    },
  })
}

export function useSaveAppearance() {
  const client = useQueryClient()
  const { scope, realm, listKey } = useThemeScope()
  return useMutation({
    mutationFn: (vars: { themeId: string; patch: AppearancePatch }) =>
      send(scope, realm.name, appearanceOperation(vars.themeId, vars.patch), parseThemeRef),
    onSuccess: (_, vars) => {
      client.setQueryData<ThemeList>(listKey, (list) => {
        const theme = list && findTheme(list, vars.themeId)
        return list && theme
          ? withTokens(list, theme.id, mergeTokens(theme.tokens, vars.patch))
          : list
      })
      void client.invalidateQueries({ queryKey: listKey })
    },
  })
}

export function useDeleteTheme() {
  const client = useQueryClient()
  const { scope, realm, listKey, pagesKey } = useThemeScope()
  return useMutation({
    mutationFn: (themeId: string) =>
      send(scope, realm.name, deleteOperation(themeId), parseThemeRef),
    onSuccess: (themeId) => {
      client.setQueryData<ThemeList>(listKey, (list) => list && withoutTheme(list, themeId))
      client.removeQueries({ queryKey: pagesKey(themeId) })
      void client.invalidateQueries({ queryKey: listKey })
    },
  })
}

export function useActivateTheme() {
  const client = useQueryClient()
  const { scope, realm, listKey, pagesKey } = useThemeScope()
  return useMutation({
    mutationFn: (themeId: string) =>
      send(scope, realm.name, activateOperation(themeId), parseThemeRef),
    onSuccess: (themeId) => {
      client.setQueryData<ThemeList>(listKey, (list) => list && withLive(list, themeId))
      void client.invalidateQueries({ queryKey: listKey })
      void client.invalidateQueries({ queryKey: pagesKey(themeId) })
    },
  })
}

export function useActivateDefault() {
  const client = useQueryClient()
  const { scope, realm, listKey } = useThemeScope()
  return useMutation({
    mutationFn: () => send(scope, realm.name, deactivateOperation(), parseDeactivated),
    onSuccess: () => {
      client.setQueryData<ThemeList>(listKey, (list) => list && withLive(list, null))
      void client.invalidateQueries({ queryKey: listKey })
    },
  })
}

export function useAuthPageDoc(themeId: string, pageType: PageTypeId | undefined) {
  const { scope, realm, pageKey } = useThemeScope()
  const ready = Boolean(themeId && pageType && scope.orgId && scope.deploymentId && realm.name)
  const loaded = useQuery({
    queryKey: pageKey(themeId, pageType ?? ''),
    queryFn:
      ready && pageType
        ? ({ signal }) =>
            send(scope, realm.name, pageGetOperation(themeId, pageType), parseLoadedPage, signal)
        : skipToken,
    ...READS,
  })
  return {
    data: loaded.data,
    isLoading: realm.isLoading || loaded.isLoading,
    error: realm.error ?? loaded.error,
    refetch: () => loaded.refetch(),
  }
}

export function useThemePack(themeId: string | undefined) {
  const client = useQueryClient()
  const { scope, realm, packKey, pageKey } = useThemeScope()
  const ready = Boolean(themeId && scope.orgId && scope.deploymentId && realm.name)
  const loaded = useQuery({
    queryKey: packKey(themeId ?? ''),
    queryFn:
      ready && themeId
        ? async ({ signal }) => {
            const pack = await send(
              scope,
              realm.name,
              themeGetOperation(themeId),
              parseThemePack,
              signal
            )
            for (const page of packPageEntries(pack)) {
              client.setQueryData<LoadedPage>(pageKey(themeId, page.pageType), page)
            }
            return pack
          }
        : skipToken,
    ...READS,
    retryOnMount: false,
  })
  return {
    view: packView({ data: loaded.data, failed: Boolean(loaded.error) }),
    isEnabled: ready,
  }
}

export function useSaveAuthPage(themeId: string) {
  const client = useQueryClient()
  const { scope, realm, listKey, pageKey, packKey } = useThemeScope()
  return useMutation({
    mutationFn: (vars: { pageType: PageTypeId; document: PageDoc }) =>
      send(
        scope,
        realm.name,
        pagePutOperation(themeId, vars.pageType, vars.document.tree),
        parseSavedPage
      ),
    onSuccess: (_, vars) => {
      const customised = vars.document.tree.length > 0
      const page: LoadedPage = { pageType: vars.pageType, document: vars.document, customised }
      client.setQueryData<LoadedPage>(pageKey(themeId, vars.pageType), page)
      client.setQueryData<ThemePack>(packKey(themeId), (pack) => pack && packWithPage(pack, page))
      client.setQueryData<ThemeList>(
        listKey,
        (list) => list && withPage(list, themeId, vars.pageType, customised)
      )
    },
  })
}

export function useResetAuthPage(themeId: string) {
  const client = useQueryClient()
  const { scope, realm, listKey, pageKey, packKey } = useThemeScope()
  return useMutation({
    mutationFn: async (pageType: PageTypeId): Promise<LoadedPage> => {
      const document = seedDoc(pageType)
      await send(
        scope,
        realm.name,
        pagePutOperation(themeId, pageType, document.tree),
        parseSavedPage
      )
      return { pageType, document, customised: true }
    },
    onSuccess: (page) => {
      client.setQueryData<LoadedPage>(pageKey(themeId, page.pageType), page)
      client.setQueryData<ThemePack>(packKey(themeId), (pack) => pack && packWithPage(pack, page))
      client.setQueryData<ThemeList>(
        listKey,
        (list) => list && withPage(list, themeId, page.pageType, true)
      )
    },
  })
}
