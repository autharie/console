import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import {
  createOperation,
  exportOperation,
  listOperation,
  renameOperation,
  updateOperation,
  type EmailType,
  type ExportFormat,
  type NewTemplate,
  type TemplateDetail,
  type TemplateSummary,
} from '@/domain/email-templates/adapters/template'
import {
  parseExport,
  parseTemplateDetail,
  parseTemplatePage,
  parseTemplateRef,
  parseVariables,
} from '@/domain/email-templates/adapters/template-result'

import { requireRealm, runIam, useRealmName, useScope } from './identity.api'

export const emailTemplateKeys = {
  all: (deploymentId: string, realm: string) => ['email-templates', deploymentId, realm] as const,
  pages: (deploymentId: string, realm: string) =>
    ['email-templates', deploymentId, realm, 'page'] as const,
  page: (deploymentId: string, realm: string, page: number, limit: number, type: string) =>
    ['email-templates', deploymentId, realm, 'page', page, limit, type] as const,
  detail: (deploymentId: string, realm: string, id: string) =>
    ['email-templates', deploymentId, realm, 'detail', id] as const,
  variables: (deploymentId: string, realm: string, type: EmailType) =>
    ['email-templates', deploymentId, realm, 'variables', type] as const,
}

const STALE_MS = 60_000
const VARIABLES_STALE_MS = 600_000
const ANY_TYPE = 'all'
const TYPE_INDEX = 6
const KIND_INDEX = 3
const PAGE_INDEX = 4

export type TemplateRows = { rows: TemplateSummary[]; hasMore: boolean }

const reads = {
  staleTime: STALE_MS,
  refetchOnWindowFocus: false,
  refetchOnReconnect: false,
  retry: false,
} as const

export function useEmailTemplates(page: number, limit: number, type: EmailType | undefined) {
  const scope = useScope()
  const realm = useRealmName()
  const listed = useQuery({
    queryKey: emailTemplateKeys.page(
      scope.deploymentId,
      realm.name ?? '',
      page,
      limit,
      type ?? ANY_TYPE
    ),
    queryFn: async ({ signal }): Promise<TemplateRows> => {
      const result = await runIam(
        scope,
        realm.name ?? '',
        listOperation(page, limit, type),
        parseTemplatePage,
        signal
      )
      return { rows: result.items, hasMore: result.nextPage !== null }
    },
    enabled: Boolean(scope.orgId && scope.deploymentId && realm.name),
    placeholderData: keepPreviousData,
    ...reads,
  })
  return {
    data: listed.data,
    isLoading: realm.isLoading || listed.isLoading,
    error: realm.error ?? listed.error,
    refetch: () => listed.refetch(),
  }
}

export function useEmailTemplate(id: string, options: { fresh?: boolean } = {}) {
  const scope = useScope()
  const realm = useRealmName()
  return useQuery({
    queryKey: emailTemplateKeys.detail(scope.deploymentId, realm.name ?? '', id),
    queryFn: ({ signal }) =>
      runIam(
        scope,
        realm.name ?? '',
        { type: 'email_templates.get', id },
        parseTemplateDetail,
        signal
      ),
    enabled: Boolean(id && scope.orgId && scope.deploymentId && realm.name),
    ...reads,
    ...(options.fresh ? { refetchOnMount: 'always' as const } : {}),
  })
}

export function useEmailTemplateVariables(type: EmailType, enabled: boolean) {
  const scope = useScope()
  const realm = useRealmName()
  return useQuery({
    queryKey: emailTemplateKeys.variables(scope.deploymentId, realm.name ?? '', type),
    queryFn: ({ signal }) =>
      runIam(
        scope,
        realm.name ?? '',
        { type: 'email_templates.variables', email_type: type },
        parseVariables,
        signal
      ),
    enabled: enabled && Boolean(scope.orgId && scope.deploymentId && realm.name),
    ...reads,
    staleTime: VARIABLES_STALE_MS,
  })
}

const onPageOne = (type: EmailType) => (query: { queryKey: readonly unknown[] }) => {
  const key = query.queryKey
  return key[PAGE_INDEX] === 1 && (key[TYPE_INDEX] === ANY_TYPE || key[TYPE_INDEX] === type)
}

export function useCreateEmailTemplate() {
  const client = useQueryClient()
  const scope = useScope()
  const realm = useRealmName()
  return useMutation({
    mutationFn: (draft: NewTemplate) =>
      runIam(scope, requireRealm(realm.name), createOperation(draft), parseTemplateRef),
    onSuccess: (created, draft) => {
      const now = new Date().toISOString()
      const row: TemplateSummary = {
        id: created.id,
        name: draft.name.trim(),
        emailType: draft.emailType,
        createdAt: now,
        updatedAt: now,
      }
      client.setQueriesData<TemplateRows>(
        {
          queryKey: emailTemplateKeys.pages(scope.deploymentId, realm.name ?? ''),
          predicate: onPageOne(draft.emailType),
        },
        (old) => (old ? { ...old, rows: [row, ...old.rows.filter((r) => r.id !== row.id)] } : old)
      )
    },
    onSettled: () =>
      client.invalidateQueries({
        queryKey: emailTemplateKeys.all(scope.deploymentId, realm.name ?? ''),
      }),
  })
}

export function useRenameEmailTemplate() {
  const client = useQueryClient()
  const scope = useScope()
  const realm = useRealmName()
  return useMutation({
    mutationFn: (v: { id: string; name: string }) =>
      runIam(scope, requireRealm(realm.name), renameOperation(v.id, v.name), parseTemplateRef),
    onSuccess: (_, v) => {
      const name = v.name.trim()
      const updatedAt = new Date().toISOString()
      client.setQueriesData<TemplateRows>(
        { queryKey: emailTemplateKeys.pages(scope.deploymentId, realm.name ?? '') },
        (old) =>
          old
            ? {
                ...old,
                rows: old.rows.map((row) => (row.id === v.id ? { ...row, name, updatedAt } : row)),
              }
            : old
      )
    },
    onSettled: () =>
      client.invalidateQueries({
        queryKey: emailTemplateKeys.all(scope.deploymentId, realm.name ?? ''),
      }),
  })
}

export function useUpdateEmailTemplate() {
  const client = useQueryClient()
  const scope = useScope()
  const realm = useRealmName()
  return useMutation({
    mutationFn: (v: { id: string; structure: Record<string, unknown>; name?: string }) =>
      runIam(
        scope,
        requireRealm(realm.name),
        updateOperation(v.id, v.structure, v.name),
        parseTemplateRef
      ),
    onSuccess: (_, v) => {
      const name = v.name?.trim()
      const updatedAt = new Date().toISOString()
      client.setQueryData<TemplateDetail>(
        emailTemplateKeys.detail(scope.deploymentId, realm.name ?? '', v.id),
        (old) =>
          old ? { ...old, structure: v.structure, ...(name ? { name } : {}), updatedAt } : old
      )
      client.setQueriesData<TemplateRows>(
        { queryKey: emailTemplateKeys.pages(scope.deploymentId, realm.name ?? '') },
        (old) =>
          old
            ? {
                ...old,
                rows: old.rows.map((row) =>
                  row.id === v.id ? { ...row, ...(name ? { name } : {}), updatedAt } : row
                ),
              }
            : old
      )
    },
    onSettled: () =>
      client.invalidateQueries({
        queryKey: emailTemplateKeys.all(scope.deploymentId, realm.name ?? ''),
      }),
  })
}

export function useDeleteEmailTemplate() {
  const client = useQueryClient()
  const scope = useScope()
  const realm = useRealmName()
  return useMutation({
    mutationFn: (v: { id: string }) =>
      runIam(
        scope,
        requireRealm(realm.name),
        { type: 'email_templates.delete', id: v.id },
        parseTemplateRef
      ),
    onSuccess: (_, v) => {
      client.setQueriesData<TemplateRows>(
        { queryKey: emailTemplateKeys.pages(scope.deploymentId, realm.name ?? '') },
        (old) => (old ? { ...old, rows: old.rows.filter((r) => r.id !== v.id) } : old)
      )
      client.removeQueries({
        queryKey: emailTemplateKeys.detail(scope.deploymentId, realm.name ?? '', v.id),
      })
    },
    onSettled: () =>
      client.invalidateQueries({
        queryKey: emailTemplateKeys.all(scope.deploymentId, realm.name ?? ''),
        predicate: (query) => query.queryKey[KIND_INDEX] !== 'detail',
      }),
  })
}

export function useExportEmailTemplate() {
  const scope = useScope()
  const realm = useRealmName()
  return useMutation({
    mutationFn: (v: { id: string; format: ExportFormat }) =>
      runIam(scope, requireRealm(realm.name), exportOperation(v.id, v.format), parseExport),
  })
}
