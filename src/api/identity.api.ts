import { useCallback, useEffect, useRef, useState } from 'react'
import { useParams } from '@tanstack/react-router'
import {
  keepPreviousData,
  useMutation,
  useQueries,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'

import { applicationType, toApplication } from '@/domain/identity/adapters/application'
import { toUser, toUserView } from '@/domain/identity/adapters/user'
import { clientRow } from '@/domain/identity/adapters/agent-client'
import { serverRow } from '@/domain/identity/adapters/agent-server'
import { groupEvents } from '@/domain/identity/adapters/webhook-catalog'
import { updateBody, type PolicyForm } from '@/domain/identity/adapters/policy-edit'
import { toDecisionRow } from '@/domain/identity/adapters/decision'
import { mergeDeliveries, toDelivery } from '@/domain/identity/adapters/delivery'
import {
  parseApplicationDetail,
  parseApplicationPage,
  parseRealmCreated,
  parsePasswordReset,
  parseJson,
  parseRevoked,
  parseUserCreated,
  parseUserDetail,
  parseUserPage,
  parseUserRef,
} from '@/domain/identity/adapters/iam-result'
import {
  hasPendingPolicy,
  policyName,
  sortPolicies,
  toPolicy,
  toPolicyRequest,
} from '@/domain/identity/adapters/policy'
import {
  endpointsOfRealm,
  hasPendingWebhook,
  requestOutcome,
  secretRotated,
  toEndpoint,
  toWebhookRequest,
} from '@/domain/identity/adapters/webhook'
import type { EndpointDraft, IdentityOrg, ReplaySummary, SsoState } from '@/domain/identity/types'
import type { Application, Policy, Realm } from '@/domain/shared/types'
import {
  CREDENTIAL_TIMEOUT_MS,
  IAM_TIMEOUT_MS,
  openEnvelope,
  openSealed,
  runSealedFlow,
  sleepFor,
  until,
  type Poll,
} from '@/lib/sealing'

import type { Schemas } from './api.client'
import { createApi, isApiError } from './http'
import * as db from './mock/identity.db'
import { queryClient } from './query-client'
import { sharedKeys, useRealms, useUsers } from './shared.api'

type Scope = { orgId: string; deploymentId: string; realmId: string }

function useScope(): Scope {
  const params = useParams({ strict: false }) as Record<string, string | undefined>
  return {
    orgId: params.orgId ?? '',
    deploymentId: params.deploymentId ?? '',
    realmId: params.realmId ?? '',
  }
}

export const identityKeys = {
  all: ['identity'] as const,
  orgs: ['identity', 'orgs'] as const,
  roles: ['identity', 'roles'] as const,
  defaultRoles: ['identity', 'default-roles'] as const,
  mockDeliveries: ['identity', 'mock-deliveries'] as const,
  mockApplications: ['identity', 'mock-applications'] as const,
  endpointOverlays: ['identity', 'endpoint-overlays'] as const,
  applications: (deploymentId: string, realm: string) =>
    ['identity', 'applications', deploymentId, realm] as const,
  applicationPage: (deploymentId: string, realm: string, page: number, limit: number) =>
    ['identity', 'applications', deploymentId, realm, 'page', page, limit] as const,
  application: (deploymentId: string, realm: string, id: string) =>
    ['identity', 'applications', deploymentId, realm, 'detail', id] as const,
  userPages: (deploymentId: string, realm: string) =>
    ['identity', 'users', deploymentId, realm] as const,
  user: (deploymentId: string, realm: string, id: string) =>
    ['identity', 'users', deploymentId, realm, 'detail', id] as const,
  userPage: (deploymentId: string, realm: string, page: number, limit: number, search: string) =>
    ['identity', 'users', deploymentId, realm, 'page', page, limit, search] as const,
  policies: (deploymentId: string) => ['identity', 'policies', deploymentId] as const,
  agents: (deploymentId: string) => ['identity', 'agents', deploymentId] as const,
  agentClients: (deploymentId: string) => ['identity', 'agents', deploymentId, 'clients'] as const,
  agentServers: (deploymentId: string) => ['identity', 'agents', deploymentId, 'servers'] as const,
  activeUsers: (deploymentId: string) => ['identity', 'active-users', deploymentId] as const,
  decisions: (deploymentId: string) => ['identity', 'decisions', deploymentId] as const,
  webhookEvents: ['identity', 'webhook-events'] as const,
  webhookRealms: (deploymentId: string) => ['identity', 'webhook-realms', deploymentId] as const,
  webhooks: (deploymentId: string) => ['identity', 'webhooks', deploymentId] as const,
  deliveries: (deploymentId: string) => ['identity', 'deliveries', deploymentId] as const,
  webhookDeliveries: (deploymentId: string, webhookId: string) =>
    ['identity', 'deliveries', deploymentId, webhookId] as const,
}

const IAM_STALE_MS = 60_000
const ACTIVE_USERS_WINDOW_MINUTES = 30 * 24 * 60
const WEBHOOK_POLL_MS = 3000
const DELIVERIES_REFRESH_MS = 30_000
const REQUEST_WAIT_MS = 120_000
const REPLAY_CONCURRENCY = 5
const DECISIONS_LIMIT = 20

type ScopeIds = Pick<Scope, 'orgId' | 'deploymentId'>

const deploymentPath = (scope: ScopeIds) => ({
  organisation_id: scope.orgId,
  deployment_id: scope.deploymentId,
})

export const useIdentityUsers = useUsers

export const useIdentityOrgs = () => useQuery({ queryKey: identityKeys.orgs, queryFn: db.listOrgs })

export const useIdentityRoles = () =>
  useQuery({ queryKey: identityKeys.roles, queryFn: db.listRoles })

export const useDefaultRoles = () =>
  useQuery({ queryKey: identityKeys.defaultRoles, queryFn: db.listDefaultRoles })

export function useRealm(realmId: string): Realm | undefined {
  return useRealms().data?.find((r) => r.id === realmId)
}

export function useRealmName() {
  const { realmId } = useScope()
  const realms = useRealms()
  const name = realms.data?.find((r) => r.id === realmId)?.name
  const unknown = !realms.isLoading && !realms.error && !name
  return {
    name,
    isLoading: realms.isLoading,
    error: realms.error ?? (unknown ? new Error('This realm is not known by the API.') : null),
  }
}

async function runIam<T>(
  scope: ScopeIds,
  realm: string,
  operation: Schemas.IamOperationBody,
  parse: (value: unknown) => T,
  signal?: AbortSignal
): Promise<T> {
  const path = deploymentPath(scope)
  return runSealedFlow<unknown, T>({
    request: async (sealingKey) => {
      const accepted = await createApi(signal).post(
        '/organisations/{organisation_id}/deployments/{deployment_id}/iam/requests',
        { path, body: { realm, operation, sealing_key: sealingKey } }
      )
      return accepted.data.request_id
    },
    poll: async (requestId): Promise<Poll<unknown>> => {
      const result = await createApi(signal).get(
        '/organisations/{organisation_id}/deployments/{deployment_id}/iam/requests/{request_id}',
        { path: { ...path, request_id: requestId } }
      )
      return 'envelope' in result.data
        ? { state: 'ready', value: result.data.envelope }
        : { state: 'pending' }
    },
    sleep: sleepFor,
    now: Date.now,
    timeoutMs: IAM_TIMEOUT_MS,
    signal,
    open: async (answer) =>
      parse(parseJson(await openEnvelope(answer.privateKey, answer.requestId, answer.value))),
  })
}

function useAbortScope() {
  const controller = useRef<AbortController | null>(null)
  const abort = useCallback(() => {
    controller.current?.abort(new Error('cancelled'))
    controller.current = null
  }, [])
  const next = useCallback(() => {
    abort()
    controller.current = new AbortController()
    return controller.current.signal
  }, [abort])
  useEffect(() => abort, [abort])
  return { next, abort }
}

export type ApplicationsPageView = {
  rows: Application[]
  hasMore: boolean
  created: Application[]
}

export function useIdentityApplications(page: number, limit: number) {
  const scope = useScope()
  const realm = useRealmName()
  const created = useQuery({
    queryKey: identityKeys.mockApplications,
    queryFn: db.listCreatedApplications,
  })
  const listed = useQuery({
    queryKey: identityKeys.applicationPage(scope.deploymentId, realm.name ?? '', page, limit),
    queryFn: async ({ signal }) => {
      const result = await runIam(
        scope,
        realm.name ?? '',
        { type: 'applications.list', page, limit },
        parseApplicationPage,
        signal
      )
      return {
        rows: result.items.map((item) => toApplication(item)),
        hasMore: result.nextPage !== null,
      }
    },
    enabled: Boolean(scope.orgId && scope.deploymentId && realm.name),
    staleTime: IAM_STALE_MS,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    retry: false,
  })
  const data: ApplicationsPageView | undefined =
    listed.data && created.data ? { ...listed.data, created: created.data } : undefined
  return {
    data,
    isLoading: realm.isLoading || listed.isLoading || created.isLoading,
    error: realm.error ?? listed.error ?? created.error,
    refetch: () => listed.refetch(),
    isFetching: listed.isFetching,
  }
}

export function useApplicationDetail(id: string) {
  const scope = useScope()
  const realm = useRealmName()
  return useQuery({
    queryKey: identityKeys.application(scope.deploymentId, realm.name ?? '', id),
    queryFn: async ({ signal }) => {
      const detail = await runIam(
        scope,
        realm.name ?? '',
        { type: 'applications.get', id },
        parseApplicationDetail,
        signal
      )
      return {
        application: toApplication(detail, detail),
        kind: applicationType(detail),
        enabled: detail.enabled,
      }
    },
    enabled: Boolean(id && scope.orgId && scope.deploymentId && realm.name),
    staleTime: IAM_STALE_MS,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    retry: false,
  })
}

export function useIdentityUsersPage(page: number, limit: number, search: string) {
  const scope = useScope()
  const realm = useRealmName()
  const listed = useQuery({
    queryKey: identityKeys.userPage(scope.deploymentId, realm.name ?? '', page, limit, search),
    queryFn: async ({ signal }) => {
      const result = await runIam(
        scope,
        realm.name ?? '',
        { type: 'users.list', page, limit, ...(search ? { search } : {}) },
        parseUserPage,
        signal
      )
      return { rows: result.items.map(toUser), hasMore: result.nextPage !== null }
    },
    enabled: Boolean(scope.orgId && scope.deploymentId && realm.name),
    staleTime: IAM_STALE_MS,
    placeholderData: keepPreviousData,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    retry: false,
  })
  return {
    data: listed.data,
    isLoading: realm.isLoading || listed.isLoading,
    error: realm.error ?? listed.error,
    refetch: () => listed.refetch(),
  }
}

export function useIdentityUser(id: string) {
  const scope = useScope()
  const realm = useRealmName()
  return useQuery({
    queryKey: identityKeys.user(scope.deploymentId, realm.name ?? '', id),
    queryFn: async ({ signal }) =>
      toUserView(
        await runIam(scope, realm.name ?? '', { type: 'users.get', id }, parseUserDetail, signal)
      ),
    enabled: Boolean(id && scope.orgId && scope.deploymentId && realm.name),
    staleTime: IAM_STALE_MS,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    retry: false,
  })
}

export type NewUserDraft = { email: string; first: string; last: string }

export function useCreateIdentityUser() {
  const client = useQueryClient()
  const scope = useScope()
  const realm = useRealmName()
  return useMutation({
    mutationFn: (draft: NewUserDraft) =>
      runIam(
        scope,
        requireRealm(realm.name),
        {
          type: 'users.create',
          email: draft.email.trim(),
          ...(draft.first.trim() ? { firstname: draft.first.trim() } : {}),
          ...(draft.last.trim() ? { lastname: draft.last.trim() } : {}),
        },
        parseUserCreated
      ),
    onSuccess: () =>
      client.invalidateQueries({
        queryKey: identityKeys.userPages(scope.deploymentId, realm.name ?? ''),
      }),
  })
}

export function useSetUserEnabled() {
  const client = useQueryClient()
  const scope = useScope()
  const realm = useRealmName()
  return useMutation({
    mutationFn: (v: { id: string; enabled: boolean }) =>
      runIam(
        scope,
        requireRealm(realm.name),
        { type: 'users.set_enabled', id: v.id, enabled: v.enabled },
        parseUserRef
      ),
    onSuccess: () =>
      client.invalidateQueries({
        queryKey: identityKeys.userPages(scope.deploymentId, realm.name ?? ''),
      }),
  })
}

export function useResetUserPassword() {
  const client = useQueryClient()
  const scope = useScope()
  const realm = useRealmName()
  return useMutation({
    mutationFn: (v: { id: string }) =>
      runIam(
        scope,
        requireRealm(realm.name),
        { type: 'users.reset_password', id: v.id },
        parsePasswordReset
      ),
    onSuccess: () =>
      client.invalidateQueries({
        queryKey: identityKeys.userPages(scope.deploymentId, realm.name ?? ''),
      }),
  })
}

export function useUnlockUser() {
  const client = useQueryClient()
  const scope = useScope()
  const realm = useRealmName()
  return useMutation({
    mutationFn: (v: { id: string }) =>
      runIam(scope, requireRealm(realm.name), { type: 'users.unlock', id: v.id }, parseUserRef),
    onSuccess: () =>
      client.invalidateQueries({
        queryKey: identityKeys.userPages(scope.deploymentId, realm.name ?? ''),
      }),
  })
}

export function useRevokeUserSessions() {
  const client = useQueryClient()
  const scope = useScope()
  const realm = useRealmName()
  return useMutation({
    mutationFn: (v: { id: string }) =>
      runIam(
        scope,
        requireRealm(realm.name),
        { type: 'users.revoke_sessions', id: v.id },
        parseRevoked
      ),
    onSuccess: () =>
      client.invalidateQueries({
        queryKey: identityKeys.userPages(scope.deploymentId, realm.name ?? ''),
      }),
  })
}

export type NewRealmDraft = {
  orgId: string
  deploymentId: string
  name: string
  displayName: string
}

const REALM_LISTED_INTERVAL_MS = 2000
const REALM_LISTED_TIMEOUT_MS = 30_000
const REALM_PENDING_MESSAGE =
  'The realm was created but the operator has not reported it yet. It will appear shortly.'

export function useCreateRealm() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: async (draft: NewRealmDraft) => {
      const displayName = draft.displayName.trim()
      const created = await runIam(
        draft,
        'master',
        {
          type: 'realms.create',
          name: draft.name,
          ...(displayName ? { display_name: displayName } : {}),
        },
        parseRealmCreated
      )
      const key = sharedKeys.deploymentRealms(draft.deploymentId)
      const listed = await until(
        async () => {
          await client.refetchQueries({ queryKey: key })
          return client.getQueryData<Realm[]>(key)
        },
        (realms) => Boolean(realms?.some((r) => r.name === created.name)),
        { intervalMs: REALM_LISTED_INTERVAL_MS, timeoutMs: REALM_LISTED_TIMEOUT_MS }
      )
      if (!listed) throw new Error(REALM_PENDING_MESSAGE)
      return created
    },
  })
}

export function useDeleteIdentityUser() {
  const client = useQueryClient()
  const scope = useScope()
  const realm = useRealmName()
  return useMutation({
    mutationFn: (v: { id: string }) =>
      runIam(scope, requireRealm(realm.name), { type: 'users.delete', id: v.id }, parseUserRef),
    onSuccess: () =>
      client.invalidateQueries({
        queryKey: identityKeys.userPages(scope.deploymentId, realm.name ?? ''),
      }),
  })
}

export function useCreatedApplication(id: string) {
  const created = useQuery({
    queryKey: identityKeys.mockApplications,
    queryFn: db.listCreatedApplications,
  })
  return { application: created.data?.find((a) => a.id === id), ready: Boolean(created.data) }
}

function usePoliciesQuery<T>(select: (policies: Schemas.AgentPolicy[]) => T) {
  const { orgId, deploymentId } = useScope()
  return useQuery({
    queryKey: identityKeys.policies(deploymentId),
    queryFn: async ({ signal }) => {
      const response = await createApi(signal).get(
        '/organisations/{organisation_id}/deployments/{deployment_id}/agents/policies',
        { path: deploymentPath({ orgId, deploymentId }) }
      )
      return sortPolicies(response.data)
    },
    select,
    enabled: Boolean(orgId && deploymentId),
    refetchInterval: (query) =>
      hasPendingPolicy(query.state.data ?? []) ? WEBHOOK_POLL_MS : false,
  })
}

const listPolicies = (policies: Schemas.AgentPolicy[]) => policies.map(toPolicy)

export const useIdentityPolicies = () => usePoliciesQuery(listPolicies)

export function useStoredPolicy(id: string) {
  const select = useCallback(
    (policies: Schemas.AgentPolicy[]) => policies.find((policy) => policy.id === id),
    [id]
  )
  return usePoliciesQuery(select)
}

export function useActiveUsers() {
  const { orgId, deploymentId } = useScope()
  return useQuery({
    queryKey: identityKeys.activeUsers(deploymentId),
    queryFn: async ({ signal }) =>
      (
        await createApi(signal).get(
          '/organisations/{organisation_id}/deployments/{deployment_id}/active-users',
          {
            path: deploymentPath({ orgId, deploymentId }),
            query: { window_minutes: ACTIVE_USERS_WINDOW_MINUTES },
          }
        )
      ).data.active_users ?? null,
    enabled: Boolean(orgId && deploymentId),
  })
}

const WEBHOOK_EVENTS_STALE_MS = 60 * 60 * 1000

export function useWebhookEvents() {
  return useQuery({
    queryKey: identityKeys.webhookEvents,
    queryFn: async ({ signal }) => (await createApi(signal).get('/webhook-events')).data,
    select: groupEvents,
    staleTime: WEBHOOK_EVENTS_STALE_MS,
  })
}

export function useWebhookRealms() {
  const { orgId, deploymentId } = useScope()
  return useQuery({
    queryKey: identityKeys.webhookRealms(deploymentId),
    queryFn: async ({ signal }) =>
      (
        await createApi(signal).get(
          '/organisations/{organisation_id}/deployments/{deployment_id}/webhook-realms',
          { path: deploymentPath({ orgId, deploymentId }) }
        )
      ).data,
    enabled: Boolean(orgId && deploymentId),
  })
}

export function useAgentSettings() {
  const { orgId, deploymentId } = useScope()
  return useQuery({
    queryKey: identityKeys.agents(deploymentId),
    queryFn: async ({ signal }) =>
      (
        await createApi(signal).get(
          '/organisations/{organisation_id}/deployments/{deployment_id}/agents',
          { path: deploymentPath({ orgId, deploymentId }) }
        )
      ).data,
    enabled: Boolean(orgId && deploymentId),
  })
}

export function useDeploymentRealmNames() {
  const { deploymentId } = useScope()
  const realms = useRealms()
  return {
    names: (realms.data ?? []).filter((r) => r.deploymentId === deploymentId).map((r) => r.name),
    isLoading: realms.isLoading,
  }
}

export function usePutAgents() {
  const client = useQueryClient()
  const { orgId, deploymentId } = useScope()
  return useMutation({
    mutationFn: async (body: Schemas.PutAgentsRequest) =>
      (
        await createApi().put(
          '/organisations/{organisation_id}/deployments/{deployment_id}/agents',
          { path: deploymentPath({ orgId, deploymentId }), body }
        )
      ).data,
    onSettled: () => client.invalidateQueries({ queryKey: identityKeys.agents(deploymentId) }),
  })
}

export function useAgentClients() {
  const { orgId, deploymentId } = useScope()
  return useQuery({
    queryKey: identityKeys.agentClients(deploymentId),
    queryFn: async ({ signal }) =>
      await createApi(signal).get(
        '/organisations/{organisation_id}/deployments/{deployment_id}/agents/clients',
        { path: deploymentPath({ orgId, deploymentId }) }
      ),
    select: (response) => ({
      approvalRequired: response.approval_required,
      truncated: response.truncated,
      rows: response.data.map((client) => clientRow(client, Date.now())),
    }),
    enabled: Boolean(orgId && deploymentId),
  })
}

export type AgentClientCommand = 'approve' | 'block' | 'unblock' | 'delete'

export function useAgentClientAction() {
  const client = useQueryClient()
  const { orgId, deploymentId } = useScope()
  return useMutation({
    mutationFn: async (v: { clientId: string; command: AgentClientCommand }) => {
      const path = { ...deploymentPath({ orgId, deploymentId }), client_id: v.clientId }
      const api = createApi()
      switch (v.command) {
        case 'approve':
          return api.post(
            '/organisations/{organisation_id}/deployments/{deployment_id}/agents/clients/{client_id}/approve',
            { path }
          )
        case 'block':
          return api.post(
            '/organisations/{organisation_id}/deployments/{deployment_id}/agents/clients/{client_id}/block',
            { path }
          )
        case 'unblock':
          return api.post(
            '/organisations/{organisation_id}/deployments/{deployment_id}/agents/clients/{client_id}/unblock',
            { path }
          )
        case 'delete':
          return api.delete(
            '/organisations/{organisation_id}/deployments/{deployment_id}/agents/clients/{client_id}',
            { path }
          )
      }
    },
    onSettled: () =>
      client.invalidateQueries({ queryKey: identityKeys.agentClients(deploymentId) }),
  })
}

export function useSetAgentApproval() {
  const client = useQueryClient()
  const { orgId, deploymentId } = useScope()
  return useMutation({
    mutationFn: async (v: { approvalRequired: boolean }) =>
      (
        await createApi().put(
          '/organisations/{organisation_id}/deployments/{deployment_id}/agents/access',
          {
            path: deploymentPath({ orgId, deploymentId }),
            body: { approval_required: v.approvalRequired },
          }
        )
      ).data,
    onSettled: () =>
      client.invalidateQueries({ queryKey: identityKeys.agentClients(deploymentId) }),
  })
}

export function useAgentServers() {
  const { orgId, deploymentId } = useScope()
  return useQuery({
    queryKey: identityKeys.agentServers(deploymentId),
    queryFn: async ({ signal }) =>
      await createApi(signal).get(
        '/organisations/{organisation_id}/deployments/{deployment_id}/agents/servers',
        { path: deploymentPath({ orgId, deploymentId }) }
      ),
    select: (response) => response.data.map(serverRow),
    enabled: Boolean(orgId && deploymentId),
  })
}

export function useRegisterAgentServer() {
  const client = useQueryClient()
  const { orgId, deploymentId } = useScope()
  return useMutation({
    mutationFn: async (body: Schemas.RegisterAgentServerRequest) =>
      (
        await createApi().post(
          '/organisations/{organisation_id}/deployments/{deployment_id}/agents/servers',
          { path: deploymentPath({ orgId, deploymentId }), body }
        )
      ).data,
    onSettled: () =>
      client.invalidateQueries({ queryKey: identityKeys.agentServers(deploymentId) }),
  })
}

export function useChangeAgentServer() {
  const client = useQueryClient()
  const { orgId, deploymentId } = useScope()
  return useMutation({
    mutationFn: async (v: { serverId: string; body: Schemas.ChangeAgentServerRequest }) =>
      (
        await createApi().put(
          '/organisations/{organisation_id}/deployments/{deployment_id}/agents/servers/{server_id}',
          {
            path: { ...deploymentPath({ orgId, deploymentId }), server_id: v.serverId },
            body: v.body,
          }
        )
      ).data,
    onSettled: () =>
      client.invalidateQueries({ queryKey: identityKeys.agentServers(deploymentId) }),
  })
}

export function useRemoveAgentServer() {
  const client = useQueryClient()
  const { orgId, deploymentId } = useScope()
  return useMutation({
    mutationFn: async (v: { serverId: string }) =>
      await createApi().delete(
        '/organisations/{organisation_id}/deployments/{deployment_id}/agents/servers/{server_id}',
        { path: { ...deploymentPath({ orgId, deploymentId }), server_id: v.serverId } }
      ),
    onSettled: () =>
      client.invalidateQueries({ queryKey: identityKeys.agentServers(deploymentId) }),
  })
}

export function useDiscoverAgentServer() {
  const client = useQueryClient()
  const { orgId, deploymentId } = useScope()
  return useMutation({
    mutationFn: async (v: { serverId: string }) =>
      await createApi().post(
        '/organisations/{organisation_id}/deployments/{deployment_id}/agents/servers/{server_id}/discover',
        { path: { ...deploymentPath({ orgId, deploymentId }), server_id: v.serverId } }
      ),
    onSettled: () =>
      client.invalidateQueries({ queryKey: identityKeys.agentServers(deploymentId) }),
  })
}

export function useAgentDecisions(policies: ReadonlyArray<{ id: string }>) {
  const { orgId, deploymentId } = useScope()
  return useQuery({
    queryKey: identityKeys.decisions(deploymentId),
    queryFn: async ({ signal }) =>
      (
        await createApi(signal).get(
          '/organisations/{organisation_id}/deployments/{deployment_id}/agents/decisions',
          { path: deploymentPath({ orgId, deploymentId }), query: { limit: DECISIONS_LIMIT } }
        )
      ).data,
    select: (decisions) => decisions.map((d) => toDecisionRow(d, policies, Date.now())),
    enabled: Boolean(orgId && deploymentId),
  })
}

export function useEndpoints() {
  const { orgId, deploymentId } = useScope()
  const realm = useRealmName()
  const overlays = useQuery({
    queryKey: identityKeys.endpointOverlays,
    queryFn: db.listEndpointOverlays,
  })
  const listed = useQuery({
    queryKey: identityKeys.webhooks(deploymentId),
    queryFn: async ({ signal }) =>
      (
        await createApi(signal).get(
          '/organisations/{organisation_id}/deployments/{deployment_id}/webhooks',
          { path: deploymentPath({ orgId, deploymentId }) }
        )
      ).data,
    enabled: Boolean(orgId && deploymentId),
    refetchInterval: (query) =>
      hasPendingWebhook(query.state.data ?? []) ? WEBHOOK_POLL_MS : false,
  })
  const data =
    listed.data && overlays.data && realm.name
      ? endpointsOfRealm(listed.data, realm.name).map((view) =>
          toEndpoint(view, overlays.data[view.id])
        )
      : undefined
  return {
    data,
    isLoading: realm.isLoading || listed.isLoading || overlays.isLoading,
    error: realm.error ?? listed.error ?? overlays.error,
    refetch: () => listed.refetch(),
  }
}

export function useDeliveries() {
  const { orgId, deploymentId } = useScope()
  const endpoints = useEndpoints()
  const mock = useQuery({ queryKey: identityKeys.mockDeliveries, queryFn: db.listMockDeliveries })
  const lists = useQueries({
    queries: (endpoints.data ?? []).map((endpoint) => ({
      queryKey: identityKeys.webhookDeliveries(deploymentId, endpoint.id),
      queryFn: async ({ signal }: { signal: AbortSignal }) =>
        (
          await createApi(signal).get(
            '/organisations/{organisation_id}/deployments/{deployment_id}/webhooks/{webhook_id}/deliveries',
            {
              path: { ...deploymentPath({ orgId, deploymentId }), webhook_id: endpoint.id },
              query: {},
            }
          )
        ).data.map(toDelivery),
      refetchInterval: DELIVERIES_REFRESH_MS,
    })),
    combine: (results) => ({
      rows: results.flatMap((r) => r.data ?? []),
      loading: results.some((r) => r.isLoading),
      error: results.find((r) => r.error)?.error ?? null,
      retry: () => results.forEach((r) => void r.refetch()),
    }),
  })
  const ready = endpoints.data && mock.data
  return {
    data: ready ? mergeDeliveries(lists.rows, mock.data ?? []) : undefined,
    isLoading: endpoints.isLoading || mock.isLoading || lists.loading,
    error: endpoints.error ?? lists.error,
    refetch: lists.retry,
  }
}

function requireRealm(name: string | undefined): string {
  if (!name) throw new Error('This realm is not known by the API. Reload and try again.')
  return name
}

type Created<T> = { data: T }

const policyOf = (created: Created<Schemas.AgentPolicy>) => toPolicy(created.data)

export function useCreatePolicy() {
  const client = useQueryClient()
  const { orgId, deploymentId } = useScope()
  return useMutation({
    mutationFn: async (v: { effect: 'permit' | 'forbid'; match: Policy['match'] }) => {
      const name = policyName(v.effect, v.match, crypto.randomUUID().slice(0, 6))
      const response = await createApi().post(
        '/organisations/{organisation_id}/deployments/{deployment_id}/agents/policies',
        {
          path: deploymentPath({ orgId, deploymentId }),
          body: toPolicyRequest(v.effect, v.match, name),
        }
      )
      return policyOf(response)
    },
    onSuccess: () => client.invalidateQueries({ queryKey: identityKeys.policies(deploymentId) }),
  })
}

export function useUpdatePolicy() {
  const client = useQueryClient()
  const { orgId, deploymentId } = useScope()
  return useMutation({
    mutationFn: async (v: { id: string; form: PolicyForm }) => {
      const stored = client
        .getQueryData<Schemas.AgentPolicy[]>(identityKeys.policies(deploymentId))
        ?.find((policy) => policy.id === v.id)
      const body = stored ? updateBody(stored, v.form) : null
      if (!body)
        throw new Error('This policy was written outside the builder and cannot be edited.')
      const response = await createApi().put(
        '/organisations/{organisation_id}/deployments/{deployment_id}/agents/policies/{policy_id}',
        { path: { ...deploymentPath({ orgId, deploymentId }), policy_id: v.id }, body }
      )
      return policyOf(response)
    },
    onSuccess: () => client.invalidateQueries({ queryKey: identityKeys.policies(deploymentId) }),
  })
}

export function useDeletePolicy() {
  const client = useQueryClient()
  const { orgId, deploymentId } = useScope()
  return useMutation({
    mutationFn: (v: { id: string }) =>
      createApi().delete(
        '/organisations/{organisation_id}/deployments/{deployment_id}/agents/policies/{policy_id}',
        { path: { ...deploymentPath({ orgId, deploymentId }), policy_id: v.id } }
      ),
    onSuccess: () => client.invalidateQueries({ queryKey: identityKeys.policies(deploymentId) }),
  })
}

export function useCreateEndpoint() {
  const client = useQueryClient()
  const { orgId, deploymentId } = useScope()
  const realm = useRealmName()
  return useMutation({
    mutationFn: async (draft: EndpointDraft) => {
      const body = toWebhookRequest(draft, requireRealm(realm.name))
      const response = await createApi().post(
        '/organisations/{organisation_id}/deployments/{deployment_id}/webhooks',
        { path: deploymentPath({ orgId, deploymentId }), body }
      )
      await db.setEndpointOverlay(response.data.id, { enabled: draft.enabled, retry: draft.retry })
      return toEndpoint(response.data, { enabled: draft.enabled, retry: draft.retry })
    },
    onSuccess: () =>
      Promise.all([
        client.invalidateQueries({ queryKey: identityKeys.webhooks(deploymentId) }),
        client.invalidateQueries({ queryKey: identityKeys.endpointOverlays }),
      ]),
  })
}

export function useSaveEndpoint() {
  const client = useQueryClient()
  const { orgId, deploymentId } = useScope()
  const realm = useRealmName()
  return useMutation({
    mutationFn: async (v: { id: string; draft: EndpointDraft }) => {
      const body = toWebhookRequest(v.draft, requireRealm(realm.name))
      const response = await createApi().put(
        '/organisations/{organisation_id}/deployments/{deployment_id}/webhooks/{webhook_id}',
        { path: { ...deploymentPath({ orgId, deploymentId }), webhook_id: v.id }, body }
      )
      await db.setEndpointOverlay(v.id, { enabled: v.draft.enabled, retry: v.draft.retry })
      return toEndpoint(response.data, { enabled: v.draft.enabled, retry: v.draft.retry })
    },
    onSuccess: () =>
      Promise.all([
        client.invalidateQueries({ queryKey: identityKeys.webhooks(deploymentId) }),
        client.invalidateQueries({ queryKey: identityKeys.endpointOverlays }),
      ]),
  })
}

export function useDeleteEndpoint() {
  const client = useQueryClient()
  const { orgId, deploymentId } = useScope()
  return useMutation({
    mutationFn: async (v: { id: string }) => {
      await createApi().delete(
        '/organisations/{organisation_id}/deployments/{deployment_id}/webhooks/{webhook_id}',
        { path: { ...deploymentPath({ orgId, deploymentId }), webhook_id: v.id } }
      )
      await db.dropEndpointRecords(v.id)
    },
    onSuccess: () =>
      Promise.all([
        client.invalidateQueries({ queryKey: identityKeys.webhooks(deploymentId) }),
        client.invalidateQueries({ queryKey: identityKeys.deliveries(deploymentId) }),
        client.invalidateQueries({ queryKey: identityKeys.mockDeliveries }),
        client.invalidateQueries({ queryKey: identityKeys.endpointOverlays }),
      ]),
  })
}

export function useToggleEndpoint() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (v: { id: string; enabled: boolean }) =>
      db.setEndpointOverlay(v.id, { enabled: v.enabled }),
    onSuccess: () => client.invalidateQueries({ queryKey: identityKeys.endpointOverlays }),
  })
}

export function useSendTestEvent() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (endpoint: Parameters<typeof db.sendTestEvent>[0]) => db.sendTestEvent(endpoint),
    onSuccess: () => client.invalidateQueries({ queryKey: identityKeys.mockDeliveries }),
  })
}

type WebhookScope = ScopeIds & { webhookId: string }

async function readWebhook(
  scope: WebhookScope,
  signal?: AbortSignal
): Promise<Schemas.WebhookView> {
  const response = await createApi(signal).get(
    '/organisations/{organisation_id}/deployments/{deployment_id}/webhooks/{webhook_id}',
    { path: { ...deploymentPath(scope), webhook_id: scope.webhookId } }
  )
  return response.data
}

const waitFor = <T>(
  read: () => Promise<T>,
  done: (value: T) => boolean,
  signal?: AbortSignal
): Promise<T | null> =>
  until(read, done, { intervalMs: WEBHOOK_POLL_MS, timeoutMs: REQUEST_WAIT_MS, signal })

export type RevealedSecret = { secret: string; version: number }

async function revealSecret(scope: WebhookScope, signal?: AbortSignal): Promise<RevealedSecret> {
  const response = await createApi(signal).get(
    '/organisations/{organisation_id}/deployments/{deployment_id}/webhooks/{webhook_id}/secret',
    { path: { ...deploymentPath(scope), webhook_id: scope.webhookId } }
  )
  return response.data
}

export function useRevealEndpointSecret() {
  const { orgId, deploymentId } = useScope()
  return useMutation({
    mutationFn: (v: { id: string }) => revealSecret({ orgId, deploymentId, webhookId: v.id }),
    gcTime: 0,
  })
}

export function useRotateEndpointSecret() {
  const client = useQueryClient()
  const { orgId, deploymentId } = useScope()
  const abortScope = useAbortScope()
  const mutation = useMutation({
    mutationFn: async (v: { id: string }): Promise<RevealedSecret> => {
      const signal = abortScope.next()
      const scope = { orgId, deploymentId, webhookId: v.id }
      const before = await readWebhook(scope, signal)
      const accepted = await createApi(signal).post(
        '/organisations/{organisation_id}/deployments/{deployment_id}/webhooks/{webhook_id}/secret/rotate',
        { path: { ...deploymentPath(scope), webhook_id: v.id } }
      )
      const requestId = accepted.data.id
      const after = await waitFor(
        () => readWebhook(scope, signal),
        (view) => {
          const { outcome } = requestOutcome(view, requestId)
          return (
            outcome === 'failed' || secretRotated(view, requestId, before.secret_version ?? null)
          )
        },
        signal
      )
      if (!after) throw new Error('The data plane did not rotate the secret in time. Try again.')
      const outcome = requestOutcome(after, requestId)
      if (outcome.outcome === 'failed') {
        throw new Error(outcome.message ?? 'The deployment could not generate a new secret.')
      }
      return revealSecret(scope, signal)
    },
    gcTime: 0,
    onSuccess: () => client.invalidateQueries({ queryKey: identityKeys.webhooks(deploymentId) }),
  })
  return {
    ...mutation,
    reset: () => {
      abortScope.abort()
      mutation.reset()
    },
  }
}

export type RetryOutcome = {
  phase: 'done' | 'failed' | 'missing' | 'unknown'
  message: string | null
}

export function useReplayDelivery() {
  const client = useQueryClient()
  const { orgId, deploymentId } = useScope()
  return useMutation({
    mutationFn: async (v: { webhookId: string; deliveryId: string }) =>
      (
        await createApi().post(
          '/organisations/{organisation_id}/deployments/{deployment_id}/webhooks/{webhook_id}/deliveries/{delivery_id}/retry',
          {
            path: {
              ...deploymentPath({ orgId, deploymentId }),
              webhook_id: v.webhookId,
              delivery_id: v.deliveryId,
            },
          }
        )
      ).data,
    onSuccess: () => client.invalidateQueries({ queryKey: identityKeys.deliveries(deploymentId) }),
  })
}

export function useWatchRetry() {
  const client = useQueryClient()
  const { orgId, deploymentId } = useScope()
  return useMutation({
    mutationFn: async (v: { webhookId: string; requestId: string }): Promise<RetryOutcome> => {
      const scope = { orgId, deploymentId, webhookId: v.webhookId }
      const view = await waitFor(
        () => readWebhook(scope),
        (current) => requestOutcome(current, v.requestId).outcome !== 'pending'
      )
      if (!view) return { phase: 'unknown', message: null }
      const { outcome, message } = requestOutcome(view, v.requestId)
      if (outcome === 'missing') return { phase: 'missing', message: null }
      return { phase: outcome === 'failed' ? 'failed' : 'done', message }
    },
    onSettled: () =>
      Promise.all([
        client.invalidateQueries({ queryKey: identityKeys.deliveries(deploymentId) }),
        client.invalidateQueries({ queryKey: identityKeys.webhooks(deploymentId) }),
      ]),
  })
}

type ReplayItem = { webhookId: string; deliveryId: string }

async function inBatches<T, R>(items: readonly T[], size: number, run: (item: T) => Promise<R>) {
  const results: R[] = []
  for (let start = 0; start < items.length; start += size) {
    results.push(...(await Promise.all(items.slice(start, start + size).map(run))))
  }
  return results
}

export function useReplayDeliveries() {
  const client = useQueryClient()
  const { orgId, deploymentId } = useScope()
  return useMutation({
    mutationFn: async (items: readonly ReplayItem[]): Promise<ReplaySummary> => {
      const outcomes = await inBatches(items, REPLAY_CONCURRENCY, async (item) => {
        try {
          await createApi().post(
            '/organisations/{organisation_id}/deployments/{deployment_id}/webhooks/{webhook_id}/deliveries/{delivery_id}/retry',
            {
              path: {
                ...deploymentPath({ orgId, deploymentId }),
                webhook_id: item.webhookId,
                delivery_id: item.deliveryId,
              },
            }
          )
          return true
        } catch (error) {
          if (isApiError(error) && error.status === 401) throw error
          return false
        }
      })
      const ok = outcomes.filter(Boolean).length
      return { ok, er: outcomes.length - ok, skip: 0 }
    },
    onSettled: () => client.invalidateQueries({ queryKey: identityKeys.deliveries(deploymentId) }),
  })
}

export type CreatedAgent = {
  clientId: string
  secret: string
  tokenUrl: string
  audience: string
}

type AgentPath = ReturnType<typeof deploymentPath>

function openAgentCredential(
  path: AgentPath,
  signal: AbortSignal,
  request: (sealingKey: Schemas.SealingJwk, signal: AbortSignal) => Promise<string>
) {
  return runSealedFlow<Schemas.DeliveredCredential, CreatedAgent>({
    request: (sealingKey) => request(sealingKey, signal),
    poll: async (requestId): Promise<Poll<Schemas.DeliveredCredential>> => {
      const result = await createApi(signal).get(
        '/organisations/{organisation_id}/deployments/{deployment_id}/agents/credentials/{request_id}',
        { path: { ...path, request_id: requestId } }
      )
      return 'sealed' in result.data ? { state: 'ready', value: result.data } : { state: 'pending' }
    },
    sleep: sleepFor,
    now: Date.now,
    timeoutMs: CREDENTIAL_TIMEOUT_MS,
    signal,
    open: async (answer) => ({
      clientId: answer.value.client_id,
      secret: await openSealed(answer.privateKey, answer.value.sealed),
      tokenUrl: answer.value.token_url,
      audience: answer.value.audience,
    }),
  })
}

export function useCreateAutonomousAgent() {
  const client = useQueryClient()
  const { orgId, deploymentId } = useScope()
  const abortScope = useAbortScope()
  const mutation = useMutation({
    mutationFn: async (v: { name: string }): Promise<CreatedAgent> => {
      const signal = abortScope.next()
      const path = deploymentPath({ orgId, deploymentId })
      return openAgentCredential(
        path,
        signal,
        async (sealingKey) =>
          (
            await createApi(signal).post(
              '/organisations/{organisation_id}/deployments/{deployment_id}/agents/autonomous',
              { path, body: { name: v.name, sealing_key: sealingKey } }
            )
          ).data.request_id
      )
    },
    gcTime: 0,
    onSuccess: () => client.invalidateQueries({ queryKey: identityKeys.agents(deploymentId) }),
  })
  return {
    ...mutation,
    reset: () => {
      abortScope.abort()
      mutation.reset()
    },
  }
}

export function useRotateAutonomousSecret() {
  const client = useQueryClient()
  const { orgId, deploymentId } = useScope()
  const abortScope = useAbortScope()
  const mutation = useMutation({
    mutationFn: async (v: { clientId: string }): Promise<CreatedAgent> => {
      const signal = abortScope.next()
      const path = deploymentPath({ orgId, deploymentId })
      return openAgentCredential(
        path,
        signal,
        async (sealingKey) =>
          (
            await createApi(signal).post(
              '/organisations/{organisation_id}/deployments/{deployment_id}/agents/autonomous/{client_id}/rotate',
              { path: { ...path, client_id: v.clientId }, body: { sealing_key: sealingKey } }
            )
          ).data.request_id
      )
    },
    gcTime: 0,
    onSuccess: () =>
      client.invalidateQueries({ queryKey: identityKeys.agentClients(deploymentId) }),
  })
  return {
    ...mutation,
    reset: () => {
      abortScope.abort()
      mutation.reset()
    },
  }
}

export function useSlowWait(active: boolean, slowAfterMs: number): boolean {
  const [slow, setSlow] = useState(false)
  useEffect(() => {
    if (!active) return
    const timer = setTimeout(() => setSlow(true), slowAfterMs)
    return () => {
      clearTimeout(timer)
      setSlow(false)
    }
  }, [active, slowAfterMs])
  return active && slow
}

const invalidate = (...keys: ReadonlyArray<readonly unknown[]>) =>
  Promise.all(keys.map((queryKey) => queryClient.invalidateQueries({ queryKey })))

export const createApplication = async (input: db.NewApplication) => {
  const created = await db.createApplication(input)
  await invalidate(identityKeys.mockApplications, sharedKeys.applications)
  return created
}

export const importUsers = async (rows: Parameters<typeof db.importUsers>[0], invite: boolean) => {
  const created = await db.importUsers(rows, invite)
  await invalidate(sharedKeys.users)
  return created
}

export const createOrg = async (input: Parameters<typeof db.createOrg>[0]) => {
  const created = await db.createOrg(input)
  await invalidate(identityKeys.orgs)
  return created
}

export const saveOrg = async (
  id: string,
  patch: Partial<Pick<IdentityOrg, 'name' | 'domain' | 'sso'>>
) => {
  const saved = await db.updateOrg(id, patch)
  await invalidate(identityKeys.orgs)
  return saved
}

export const requestSso = (id: string) => saveOrg(id, { sso: 'pending' satisfies SsoState })

export const deleteOrg = async (id: string) => {
  const removed = await db.removeOrg(id)
  await invalidate(identityKeys.orgs)
  return removed
}

export const createRole = async (input: Parameters<typeof db.createRole>[0]) => {
  const created = await db.createRole(input)
  await invalidate(identityKeys.roles)
  return created
}

export const saveRole = async (id: string, description: string, includes: string[]) => {
  const saved = await db.updateRole(id, description, includes)
  await invalidate(identityKeys.roles)
  return saved
}

export const deleteRole = async (id: string) => {
  const removed = await db.removeRole(id)
  await invalidate(identityKeys.roles, identityKeys.defaultRoles)
  return removed
}

export const addDefaultRole = async (name: string) => {
  const added = await db.addDefaultRole(name)
  await invalidate(identityKeys.defaultRoles)
  return added
}

export const removeDefaultRole = async (name: string) => {
  const removed = await db.removeDefaultRole(name)
  await invalidate(identityKeys.defaultRoles)
  return removed
}

export const replayMockDelivery = async (
  id: string,
  endpoint: Parameters<typeof db.replayMockDelivery>[1]
) => {
  const result = await db.replayMockDelivery(id, endpoint)
  await invalidate(identityKeys.mockDeliveries)
  return result
}

export const replayMockDeliveries = async (
  items: Parameters<typeof db.replayMockDeliveries>[0]
) => {
  const result = await db.replayMockDeliveries(items)
  await invalidate(identityKeys.mockDeliveries)
  return result
}

export const isMockDelivery = db.isMockDelivery
