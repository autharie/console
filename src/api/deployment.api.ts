import { useEffect, useRef, useState } from 'react'
import {
  keepPreviousData,
  useInfiniteQuery,
  useMutation,
  useQueries,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'

import type { Schemas } from '@/api/api.client'
import {
  activityOf,
  isForDeployment,
  versionHistoryOf,
  type NameLookup,
} from '@/domain/deployment/adapters/audit'
import { addRange, removeRange } from '@/domain/deployment/adapters/network-access'
import {
  levelFloor,
  minuteFloor as logMinute,
  SEARCH_LIMIT,
  windowOf as logWindow,
} from '@/domain/deployment/adapters/logs'
import {
  METRIC_NAMES,
  minuteFloor as usageMinute,
  previousWindow,
  windowOf as usageWindow,
} from '@/domain/deployment/adapters/usage'
import { detailPollMs, UPGRADE_POLL_MS } from '@/domain/deployment/adapters/status'
import { hasSnapshotSince, scheduleRequest } from '@/domain/deployment/adapters/backups'
import { generalChange } from '@/domain/deployment/adapters/deployment-state'
import {
  policyAfterToggle,
  windowFromView,
  type ToggleKey,
} from '@/domain/deployment/adapters/upgrade'
import {
  ADMIN_REALM,
  holdsAccount,
  parseAdminAccount,
  type AdminAccount,
} from '@/domain/deployment/logic/admin-account'
import {
  generateSealingKeyPair,
  IAM_POLL_MAX_MS,
  IAM_POLL_MS,
  isSealed,
  openEnvelope,
  parseCredentials,
  type AdminCredentials,
} from '@/domain/deployment/logic/iam-sealed'
import {
  attemptAfter,
  backoffMs,
  dropOverlap,
  keepRecent,
  readLogStream,
  StreamRefused,
  whyNotReopened,
  whyRefused,
  type StreamLine,
} from '@/domain/deployment/logic/log-stream'
import type {
  BackupSchedule,
  GeneralSettings,
  Grant,
  LogLevelFilter,
  LogRange,
  MetricKey,
  TrafficRange,
} from '@/domain/deployment/types'
import { parseJson, parseUserPage } from '@/domain/identity/adapters/iam-result'
import { realmIssuer } from '@/domain/shared/logic/issuer'
import type { Deployment } from '@/domain/shared/types'
import { getAccessToken } from '@/lib/auth'
import { appConfig } from '@/lib/config'
import { isSpaceRoute, useRoute } from '@/lib/nav'

import { createApi, isApiError } from './http'
import * as db from './mock/deployment.db'
import { useDeployments, useRealms } from './shared.api'
import { sharedKeys } from './shared.keys'

export const deploymentKeys = {
  all: ['deployment'] as const,
  state: (id: string) => ['deployment', 'state', id] as const,
  detail: (id: string) => ['deployment', 'state', id, 'detail'] as const,
  schedule: (id: string) => ['deployment', 'state', id, 'schedule'] as const,
  backups: (id: string) => ['deployment', 'state', id, 'backups'] as const,
  snapshotRequests: (id: string) => ['deployment', 'snapshot-requests', id] as const,
  network: (id: string) => ['deployment', 'state', id, 'network'] as const,
  subscription: (id: string) => ['deployment', 'state', id, 'subscription'] as const,
  mock: (id: string) => ['deployment', 'state', id, 'mock'] as const,
  upgrade: (id: string) => ['deployment', 'state', id, 'upgrade'] as const,
  releases: (id: string) => ['deployment', 'state', id, 'releases'] as const,
  quotas: (id: string) => ['deployment', 'state', id, 'quotas'] as const,
  availability: (id: string) => ['deployment', 'state', id, 'availability'] as const,
  recoveries: (orgId: string) => ['deployment', 'recoveries', orgId] as const,
  offers: (orgId: string) => ['deployment', 'offers', orgId] as const,
  tiers: (orgId: string) => ['deployment', 'tiers', orgId] as const,
  usage: (id: string, metric: string, from: number, until: number) =>
    ['deployment', 'usage', id, metric, from, until] as const,
  activeUsers: (id: string, minutes: number) =>
    ['deployment', 'active-users', id, minutes] as const,
  audit: (orgId: string, id: string) => ['deployment', 'audit', orgId, id] as const,
  actions: (orgId: string, id: string) => ['deployment', 'actions', orgId, id] as const,
  action: (orgId: string, id: string, actionId: string) =>
    ['deployment', 'actions', orgId, id, actionId] as const,
  adminAccountAll: (id: string) => ['deployment', 'admin-account', id] as const,
  adminAccount: (id: string, email: string) => ['deployment', 'admin-account', id, email] as const,
  logsAll: ['deployment', 'logs'] as const,
  tracesAll: ['deployment', 'traces'] as const,
}

function useOrgId(): string {
  const route = useRoute()
  return isSpaceRoute(route) ? route.orgId : ''
}

export const apiMessage = (error: unknown): string =>
  isApiError(error)
    ? error.message
    : error instanceof Error
      ? error.message
      : 'Something went wrong'

const SNAPSHOT_POLL_MS = 5000
const SNAPSHOT_POLL_MAX_MS = 120_000

function useDbSync() {
  const client = useQueryClient()
  useEffect(
    () =>
      db.subscribeDeploymentDb(
        () =>
          void client.invalidateQueries({
            queryKey: [...deploymentKeys.all, 'state'],
            predicate: (q) => q.queryKey[3] === 'mock',
          })
      ),
    [client]
  )
}

export function useDeployment(deploymentId: string): Deployment | undefined {
  return useDeployments().data?.find((d) => d.id === deploymentId)
}

export type DeploymentDetail = {
  view: Schemas.DeploymentView
  provisioning: Schemas.Provisioning | null
}

export async function readDeployment(
  orgId: string,
  deploymentId: string,
  signal?: AbortSignal
): Promise<DeploymentDetail> {
  const response = await createApi(signal).get(
    '/organisations/{organisation_id}/deployments/{deployment_id}',
    { path: { organisation_id: orgId, deployment_id: deploymentId } }
  )
  return { view: response.data, provisioning: response.provisioning ?? null }
}

export function useDeploymentDetail(deploymentId: string) {
  const orgId = useOrgId()
  return useQuery({
    queryKey: deploymentKeys.detail(deploymentId),
    queryFn: ({ signal }) => readDeployment(orgId, deploymentId, signal),
    enabled: Boolean(orgId && deploymentId),
    refetchInterval: (query) => detailPollMs(query.state.data?.view.status),
  })
}

export function useIssuer(deploymentId: string, realmId?: string): string {
  const hostname = useDeploymentDetail(deploymentId).data?.view.hostname
  const realms = useRealms().data?.filter((r) => r.deploymentId === deploymentId)
  const realm = realmId ? realms?.find((r) => r.id === realmId) : realms?.[0]
  return realmIssuer(hostname ?? undefined, realm?.name)
}

export function useBackupSchedule(deploymentId: string) {
  const orgId = useOrgId()
  return useQuery({
    queryKey: deploymentKeys.schedule(deploymentId),
    queryFn: async ({ signal }) =>
      (
        await createApi(signal).get(
          '/organisations/{organisation_id}/deployments/{deployment_id}/backup-schedule',
          { path: { organisation_id: orgId, deployment_id: deploymentId } }
        )
      ).data,
    enabled: Boolean(orgId && deploymentId),
  })
}

export function useSnapshotRequests(deploymentId: string) {
  const client = useQueryClient()
  const key = deploymentKeys.snapshotRequests(deploymentId)
  return useQuery({
    queryKey: key,
    queryFn: () => client.getQueryData<number[]>(key) ?? [],
    staleTime: Infinity,
    gcTime: Infinity,
  })
}

export function useBackups(deploymentId: string) {
  const orgId = useOrgId()
  const requests = useSnapshotRequests(deploymentId).data ?? []
  const last = requests[requests.length - 1] ?? null
  return useQuery({
    queryKey: deploymentKeys.backups(deploymentId),
    queryFn: async ({ signal }) =>
      (
        await createApi(signal).get(
          '/organisations/{organisation_id}/deployments/{deployment_id}/backups',
          { path: { organisation_id: orgId, deployment_id: deploymentId } }
        )
      ).data,
    enabled: Boolean(orgId && deploymentId),
    refetchInterval: (query) => {
      if (last === null || Date.now() - last > SNAPSHOT_POLL_MAX_MS) return false
      const newest = Math.max(0, ...(query.state.data ?? []).map((b) => Date.parse(b.started_at)))
      return hasSnapshotSince(newest, last) ? false : SNAPSHOT_POLL_MS
    },
  })
}

export function useNetworkAccess(deploymentId: string) {
  const orgId = useOrgId()
  return useQuery({
    queryKey: deploymentKeys.network(deploymentId),
    queryFn: async ({ signal }) =>
      (
        await createApi(signal).get(
          '/organisations/{organisation_id}/deployments/{deployment_id}/network-access',
          { path: { organisation_id: orgId, deployment_id: deploymentId } }
        )
      ).data,
    enabled: Boolean(orgId && deploymentId),
  })
}

export function useSubscription(deploymentId: string) {
  const orgId = useOrgId()
  return useQuery({
    queryKey: deploymentKeys.subscription(deploymentId),
    queryFn: ({ signal }) =>
      createApi(signal).get(
        '/organisations/{organisation_id}/deployments/{deployment_id}/subscription',
        { path: { organisation_id: orgId, deployment_id: deploymentId } }
      ),
    enabled: Boolean(orgId && deploymentId),
  })
}

export function useMockSlice(deploymentId: string) {
  useDbSync()
  return useQuery({
    queryKey: deploymentKeys.mock(deploymentId),
    queryFn: () => db.getMockSlice(deploymentId),
  })
}

export function useRecoveries(orgId: string) {
  return useQuery({
    queryKey: deploymentKeys.recoveries(orgId),
    queryFn: async ({ signal }) =>
      (
        await createApi(signal).get('/organisations/{organisation_id}/deployments', {
          path: { organisation_id: orgId },
        })
      ).data,
    enabled: Boolean(orgId),
  })
}

export function useReleaseAvailability(deploymentId: string) {
  const orgId = useOrgId()
  return useQuery({
    queryKey: deploymentKeys.releases(deploymentId),
    queryFn: async ({ signal }) =>
      (
        await createApi(signal).get('/releases/deployments/{organisation_id}/{deployment_id}', {
          path: { organisation_id: orgId, deployment_id: deploymentId },
        })
      ).data,
    enabled: Boolean(orgId && deploymentId),
  })
}

export function useUpgradeInFlight(deploymentId: string) {
  const orgId = useOrgId()
  const client = useQueryClient()
  const detail = useDeploymentDetail(deploymentId).data?.view.status
  const query = useQuery({
    queryKey: deploymentKeys.upgrade(deploymentId),
    queryFn: async ({ signal }) =>
      (
        await createApi(signal).get(
          '/organisations/{organisation_id}/deployments/{deployment_id}/upgrade',
          { path: { organisation_id: orgId, deployment_id: deploymentId } }
        )
      ).data ?? null,
    enabled: Boolean(orgId && deploymentId),
    refetchInterval: (q) => (q.state.data || detail === 'upgrading' ? UPGRADE_POLL_MS : false),
  })
  const active = Boolean(query.data)
  const was = useRef(false)
  useEffect(() => {
    if (was.current && !active) {
      void client.invalidateQueries({ queryKey: deploymentKeys.detail(deploymentId) })
      void client.invalidateQueries({ queryKey: sharedKeys.orgDeployments(orgId) })
      void client.invalidateQueries({ queryKey: deploymentKeys.releases(deploymentId) })
    }
    was.current = active
  }, [active, client, deploymentId, orgId])
  return query
}

export function useUsageSeries(deploymentId: string, metric: string, from: number, until: number) {
  const orgId = useOrgId()
  return useQuery({
    queryKey: deploymentKeys.usage(deploymentId, metric, from, until),
    queryFn: async ({ signal }) =>
      (
        await createApi(signal).get(
          '/organisations/{organisation_id}/deployments/{deployment_id}/usage-metrics/{metric}',
          {
            path: { organisation_id: orgId, deployment_id: deploymentId, metric },
            query: { from: new Date(from).toISOString(), until: new Date(until).toISOString() },
          }
        )
      ).data,
    enabled: Boolean(orgId && deploymentId),
    placeholderData: keepPreviousData,
  })
}

const METRIC_ORDER: MetricKey[] = ['req', 'sig', 'mau', 'tok']

export function useTrafficMetrics(deploymentId: string, range: TrafficRange) {
  const orgId = useOrgId()
  const current = usageWindow(range, Date.now())
  const previous = previousWindow(current)
  const fetchSeries = (metric: MetricKey, window: { from: number; until: number }) => ({
    queryKey: deploymentKeys.usage(deploymentId, METRIC_NAMES[metric], window.from, window.until),
    queryFn: async ({ signal }: { signal: AbortSignal }) =>
      (
        await createApi(signal).get(
          '/organisations/{organisation_id}/deployments/{deployment_id}/usage-metrics/{metric}',
          {
            path: {
              organisation_id: orgId,
              deployment_id: deploymentId,
              metric: METRIC_NAMES[metric],
            },
            query: {
              from: new Date(window.from).toISOString(),
              until: new Date(window.until).toISOString(),
            },
          }
        )
      ).data,
    enabled: Boolean(orgId && deploymentId),
  })
  return useQueries({
    queries: METRIC_ORDER.flatMap((metric) => [
      fetchSeries(metric, current),
      fetchSeries(metric, previous),
    ]),
    combine: (results) => ({
      isLoading: results.some((r) => r.isLoading),
      error: results.find((r) => r.error)?.error ?? null,
      refetch: () => results.forEach((r) => void r.refetch()),
      window: current,
      byMetric: Object.fromEntries(
        METRIC_ORDER.map((metric, i) => [
          metric,
          { current: results[i * 2]?.data, previous: results[i * 2 + 1]?.data },
        ])
      ) as Record<
        MetricKey,
        { current?: Schemas.UsageBucketResponse[]; previous?: Schemas.UsageBucketResponse[] }
      >,
    }),
  })
}

export function useActiveUsers(deploymentId: string, minutes: number) {
  const orgId = useOrgId()
  return useQuery({
    queryKey: deploymentKeys.activeUsers(deploymentId, minutes),
    queryFn: async ({ signal }) =>
      (
        await createApi(signal).get(
          '/organisations/{organisation_id}/deployments/{deployment_id}/active-users',
          {
            path: { organisation_id: orgId, deployment_id: deploymentId },
            query: { window_minutes: minutes },
          }
        )
      ).data.active_users ?? null,
    enabled: Boolean(orgId && deploymentId),
  })
}

export function useAvailability(deploymentId: string) {
  const orgId = useOrgId()
  return useQuery({
    queryKey: deploymentKeys.availability(deploymentId),
    queryFn: async ({ signal }) =>
      (
        await createApi(signal).get(
          '/organisations/{organisation_id}/deployments/{deployment_id}/availability',
          {
            path: { organisation_id: orgId, deployment_id: deploymentId },
            query: { days: 90 },
          }
        )
      ).data,
    enabled: Boolean(orgId && deploymentId),
  })
}

export function useQuotas(deploymentId: string) {
  const orgId = useOrgId()
  return useQuery({
    queryKey: deploymentKeys.quotas(deploymentId),
    queryFn: async ({ signal }) =>
      (
        await createApi(signal).get(
          '/organisations/{organisation_id}/deployments/{deployment_id}/quotas',
          { path: { organisation_id: orgId, deployment_id: deploymentId } }
        )
      ).data,
    enabled: Boolean(orgId && deploymentId),
  })
}

const AUDIT_PAGES = 3

export function useAuditEntries(deploymentId: string, wanted: number) {
  const orgId = useOrgId()
  return useQuery({
    queryKey: [...deploymentKeys.audit(orgId, deploymentId), wanted],
    queryFn: async ({ signal }) => {
      const found: Schemas.AuditEntry[] = []
      let cursor: string | undefined
      for (let page = 0; page < AUDIT_PAGES && found.length < wanted; page += 1) {
        const response = await createApi(signal).get('/organisations/{organisation_id}/audit-log', {
          path: { organisation_id: orgId },
          query: { limit: 50, cursor },
        })
        found.push(...response.data.filter((e) => isForDeployment(e, deploymentId)))
        cursor = response.next_cursor ?? undefined
        if (!cursor) break
      }
      return found
    },
    enabled: Boolean(orgId && deploymentId),
  })
}

const ACTIONS_PAGE = 10

export function useActions(deploymentId: string) {
  const orgId = useOrgId()
  return useInfiniteQuery({
    queryKey: deploymentKeys.actions(orgId, deploymentId),
    queryFn: ({ signal, pageParam }) =>
      createApi(signal).get(
        '/organisations/{organisation_id}/deployments/{deployment_id}/actions',
        {
          path: { organisation_id: orgId, deployment_id: deploymentId },
          query: { limit: ACTIONS_PAGE, cursor: pageParam },
        }
      ),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (last) => last.next_cursor ?? undefined,
    enabled: Boolean(orgId && deploymentId),
  })
}

export function useAction(deploymentId: string, actionId: string) {
  const orgId = useOrgId()
  return useQuery({
    queryKey: deploymentKeys.action(orgId, deploymentId, actionId),
    queryFn: async ({ signal }) =>
      (
        await createApi(signal).get(
          '/organisations/{organisation_id}/deployments/{deployment_id}/actions/{action_id}',
          {
            path: { organisation_id: orgId, deployment_id: deploymentId, action_id: actionId },
          }
        )
      ).data,
    enabled: Boolean(orgId && deploymentId && actionId),
  })
}

export function useActivity(deploymentId: string, lookup: NameLookup) {
  const entries = useAuditEntries(deploymentId, 5)
  return {
    ...entries,
    data: entries.data ? activityOf(entries.data, deploymentId, lookup, Date.now()) : undefined,
  }
}

export function useVersionHistory(deploymentId: string, lookup: NameLookup) {
  const entries = useAuditEntries(deploymentId, 50)
  return {
    ...entries,
    data: entries.data ? versionHistoryOf(entries.data, deploymentId, lookup) : undefined,
  }
}

export function useOffers() {
  const orgId = useOrgId()
  return useQuery({
    queryKey: deploymentKeys.offers(orgId),
    queryFn: async ({ signal }) =>
      (
        await createApi(signal).get('/organisations/{organisation_id}/offers', {
          path: { organisation_id: orgId },
        })
      ).data,
    enabled: Boolean(orgId),
  })
}

export function useBillingTiers() {
  const orgId = useOrgId()
  return useQuery({
    queryKey: deploymentKeys.tiers(orgId),
    queryFn: async ({ signal }) =>
      (
        await createApi(signal).get('/organisations/{organisation_id}/billing/tiers', {
          path: { organisation_id: orgId },
        })
      ).data,
    enabled: Boolean(orgId),
  })
}

export function useRegionNames() {
  return useQuery({
    queryKey: ['deployment', 'regions'] as const,
    queryFn: async ({ signal }) => (await createApi(signal).get('/regions')).data,
  })
}

export async function stopDeployment(orgId: string, deploymentId: string) {
  return (
    await createApi().post('/organisations/{organisation_id}/deployments/{deployment_id}/stop', {
      path: { organisation_id: orgId, deployment_id: deploymentId },
    })
  ).data
}

export async function startDeployment(orgId: string, deploymentId: string) {
  return (
    await createApi().post('/organisations/{organisation_id}/deployments/{deployment_id}/start', {
      path: { organisation_id: orgId, deployment_id: deploymentId },
    })
  ).data
}

export async function upgradeDeployment(orgId: string, deploymentId: string, version: string) {
  return await createApi().post(
    '/organisations/{organisation_id}/deployments/{deployment_id}/upgrade',
    {
      path: { organisation_id: orgId, deployment_id: deploymentId },
      body: { version },
    }
  )
}

export function useUpgrade() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (v: { orgId: string; id: string; version: string }) =>
      upgradeDeployment(v.orgId, v.id, v.version),
    onSuccess: (_result, v) =>
      Promise.all([
        client.invalidateQueries({ queryKey: deploymentKeys.state(v.id) }),
        client.invalidateQueries({ queryKey: sharedKeys.orgDeployments(v.orgId) }),
      ]),
  })
}

export function useSaveGeneral(deploymentId: string) {
  const orgId = useOrgId()
  const client = useQueryClient()
  return useMutation({
    mutationFn: async (v: { saved: GeneralSettings; draft: GeneralSettings }) => {
      const change = generalChange(v.saved, v.draft)
      if (change.name !== null) {
        await createApi().patch('/organisations/{organisation_id}/deployments/{deployment_id}', {
          path: { organisation_id: orgId, deployment_id: deploymentId },
          body: { name: change.name },
        })
      }
      if (change.window !== null) await db.saveWindow(deploymentId, change.window)
      if (change.description !== null) await db.saveDescription(deploymentId, change.description)
    },
    onSettled: () =>
      Promise.all([
        client.invalidateQueries({ queryKey: deploymentKeys.state(deploymentId) }),
        client.invalidateQueries({ queryKey: sharedKeys.orgDeployments(orgId) }),
      ]),
  })
}

export function useSetToggle(deploymentId: string) {
  const orgId = useOrgId()
  const client = useQueryClient()
  return useMutation({
    mutationFn: async (v: { key: ToggleKey | 'extcopy'; on: boolean }) => {
      if (v.key === 'extcopy') return db.setExtcopy(deploymentId, v.on)
      const fresh = await client.fetchQuery({
        queryKey: deploymentKeys.detail(deploymentId),
        queryFn: ({ signal }) => readDeployment(orgId, deploymentId, signal),
        staleTime: 0,
      })
      return createApi().put(
        '/organisations/{organisation_id}/deployments/{deployment_id}/upgrade-settings',
        {
          path: { organisation_id: orgId, deployment_id: deploymentId },
          body: {
            auto_upgrade: policyAfterToggle(fresh.view.auto_upgrade, v.key, v.on),
            maintenance_window: windowFromView(fresh.view.maintenance_window),
          },
        }
      )
    },
    onSettled: () =>
      Promise.all([
        client.invalidateQueries({ queryKey: deploymentKeys.state(deploymentId) }),
        client.invalidateQueries({ queryKey: sharedKeys.orgDeployments(orgId) }),
      ]),
  })
}

export function useSaveSchedule(deploymentId: string) {
  const orgId = useOrgId()
  const client = useQueryClient()
  return useMutation({
    mutationFn: async (v: { draft: BackupSchedule; current: Schemas.BackupSchedule | undefined }) =>
      (
        await createApi().put(
          '/organisations/{organisation_id}/deployments/{deployment_id}/backup-schedule',
          {
            path: { organisation_id: orgId, deployment_id: deploymentId },
            body: scheduleRequest(v.draft, v.current),
          }
        )
      ).data,
    onSuccess: (schedule) => {
      client.setQueryData(deploymentKeys.schedule(deploymentId), schedule)
      return client.invalidateQueries({ queryKey: deploymentKeys.schedule(deploymentId) })
    },
  })
}

export function useTakeSnapshot(deploymentId: string) {
  const orgId = useOrgId()
  const client = useQueryClient()
  return useMutation({
    mutationFn: () =>
      createApi().post('/organisations/{organisation_id}/deployments/{deployment_id}/backups', {
        path: { organisation_id: orgId, deployment_id: deploymentId },
      }),
    onSuccess: () => {
      client.setQueryData<number[]>(deploymentKeys.snapshotRequests(deploymentId), (held) => [
        ...(held ?? []),
        Date.now(),
      ])
      return client.invalidateQueries({ queryKey: deploymentKeys.backups(deploymentId) })
    },
  })
}

export function useRestoreBackup(deploymentId: string) {
  const orgId = useOrgId()
  const client = useQueryClient()
  return useMutation({
    mutationFn: async (v: { backupId: string; name: string; region: string | null }) =>
      (
        await createApi().post(
          '/organisations/{organisation_id}/deployments/{deployment_id}/backups/{backup_id}/restore',
          {
            path: { organisation_id: orgId, deployment_id: deploymentId, backup_id: v.backupId },
            body: { name: v.name, region: v.region },
          }
        )
      ).data,
    onSuccess: () =>
      Promise.all([
        client.invalidateQueries({ queryKey: sharedKeys.orgDeployments(orgId) }),
        client.invalidateQueries({ queryKey: deploymentKeys.recoveries(orgId) }),
      ]),
  })
}

export function useCutover(deploymentId: string) {
  const orgId = useOrgId()
  const client = useQueryClient()
  return useMutation({
    mutationFn: async (v: { promotedId: string }) =>
      (
        await createApi().post(
          '/organisations/{organisation_id}/deployments/{deployment_id}/cutover',
          {
            path: { organisation_id: orgId, deployment_id: v.promotedId },
            body: { demote: deploymentId },
          }
        )
      ).data,
    onSuccess: (_result, v) =>
      Promise.all([
        client.invalidateQueries({ queryKey: deploymentKeys.state(deploymentId) }),
        client.invalidateQueries({ queryKey: deploymentKeys.state(v.promotedId) }),
        client.invalidateQueries({ queryKey: deploymentKeys.recoveries(orgId) }),
        client.invalidateQueries({ queryKey: sharedKeys.orgDeployments(orgId) }),
      ]),
  })
}

async function putRanges(orgId: string, deploymentId: string, ranges: string[]) {
  return (
    await createApi().put(
      '/organisations/{organisation_id}/deployments/{deployment_id}/network-access',
      {
        path: { organisation_id: orgId, deployment_id: deploymentId },
        body: { allowed_cidrs: ranges },
      }
    )
  ).data
}

async function latestRanges(orgId: string, deploymentId: string): Promise<string[]> {
  const response = await createApi().get(
    '/organisations/{organisation_id}/deployments/{deployment_id}/network-access',
    { path: { organisation_id: orgId, deployment_id: deploymentId } }
  )
  return response.data.kind === 'restricted' ? [...response.data.allowed] : []
}

export function useAddCidr(deploymentId: string) {
  const orgId = useOrgId()
  const client = useQueryClient()
  return useMutation({
    mutationFn: async (v: { range: string; label: string }) => {
      const current = await latestRanges(orgId, deploymentId)
      const saved = await putRanges(orgId, deploymentId, addRange(current, v.range))
      await db.setLabel(deploymentId, v.range, v.label)
      return saved
    },
    onSuccess: () =>
      Promise.all([
        client.invalidateQueries({ queryKey: deploymentKeys.network(deploymentId) }),
        client.invalidateQueries({ queryKey: deploymentKeys.detail(deploymentId) }),
      ]),
  })
}

export function useRemoveCidr(deploymentId: string) {
  const orgId = useOrgId()
  const client = useQueryClient()
  return useMutation({
    mutationFn: async (range: string) => {
      const current = await latestRanges(orgId, deploymentId)
      return putRanges(orgId, deploymentId, removeRange(current, range))
    },
    onSuccess: () =>
      Promise.all([
        client.invalidateQueries({ queryKey: deploymentKeys.network(deploymentId) }),
        client.invalidateQueries({ queryKey: deploymentKeys.detail(deploymentId) }),
      ]),
  })
}

const sleep = (ms: number, signal?: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    if (signal?.aborted) return reject(signal.reason)
    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', onAbort)
      resolve()
    }, ms)
    const onAbort = () => {
      clearTimeout(timer)
      reject(signal?.reason)
    }
    signal?.addEventListener('abort', onAbort, { once: true })
  })

async function runMasterIam<T>(
  orgId: string,
  deploymentId: string,
  operation: Schemas.IamOperationBody,
  parse: (clear: string) => T,
  signal?: AbortSignal
): Promise<T> {
  const api = createApi(signal)
  const path = { organisation_id: orgId, deployment_id: deploymentId }
  const keys = await generateSealingKeyPair()
  signal?.throwIfAborted()
  const accepted = await api.post(
    '/organisations/{organisation_id}/deployments/{deployment_id}/iam/requests',
    { path, body: { realm: ADMIN_REALM, operation, sealing_key: keys.publicJwk } }
  )
  const requestId = accepted.data.request_id
  const startedAt = Date.now()
  while (Date.now() - startedAt < IAM_POLL_MAX_MS) {
    signal?.throwIfAborted()
    const result = await api.get(
      '/organisations/{organisation_id}/deployments/{deployment_id}/iam/requests/{request_id}',
      { path: { ...path, request_id: requestId } }
    )
    if (isSealed(result)) {
      return parse(await openEnvelope(keys.privateKey, requestId, result.data.envelope))
    }
    await sleep(IAM_POLL_MS, signal)
  }
  throw new Error('The data plane did not answer in time. Try again.')
}

const issueAdminAccess = (orgId: string, deploymentId: string, signal?: AbortSignal) =>
  runMasterIam(orgId, deploymentId, { type: 'admin_access.issue' }, parseCredentials, signal)

const ADMIN_LOOKUP_LIMIT = 50
const ADMIN_ACCOUNT_STALE_MS = 5 * 60_000

export function useAdminAccount(deploymentId: string, email: string, serving: boolean) {
  const orgId = useOrgId()
  return useQuery({
    queryKey: deploymentKeys.adminAccount(deploymentId, email),
    queryFn: async ({ signal }) => {
      const page = await runMasterIam(
        orgId,
        deploymentId,
        { type: 'users.list', page: 1, limit: ADMIN_LOOKUP_LIMIT, search: email },
        (clear) => parseUserPage(parseJson(clear)),
        signal
      )
      return holdsAccount(page.items, email)
    },
    enabled: Boolean(orgId && deploymentId && email && serving),
    staleTime: ADMIN_ACCOUNT_STALE_MS,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    retry: false,
  })
}

export function useIssueAdminAccount(deploymentId: string) {
  const orgId = useOrgId()
  const client = useQueryClient()
  const controller = useRef<AbortController | null>(null)
  useEffect(() => {
    const own = new AbortController()
    controller.current = own
    return () => own.abort()
  }, [])
  return useMutation({
    gcTime: 0,
    mutationFn: (): Promise<AdminAccount> =>
      runMasterIam(
        orgId,
        deploymentId,
        { type: 'admin_user.issue' },
        (clear) => parseAdminAccount(parseJson(clear)),
        controller.current?.signal
      ),
    onSuccess: () =>
      client.setQueriesData({ queryKey: deploymentKeys.adminAccountAll(deploymentId) }, true),
  })
}

export type IssuedAccess = AdminCredentials & { grant: Grant }

export function useIssueGrant(deploymentId: string) {
  const orgId = useOrgId()
  const client = useQueryClient()
  const controller = useRef<AbortController | null>(null)
  useEffect(() => {
    const own = new AbortController()
    controller.current = own
    return () => own.abort()
  }, [])
  return useMutation({
    gcTime: 0,
    mutationFn: async (v: { who: string }): Promise<IssuedAccess> => {
      const credentials = await issueAdminAccess(orgId, deploymentId, controller.current?.signal)
      const grant: Grant = {
        id: crypto.randomUUID(),
        name: v.who,
        issued: 'Just now',
        expires: 'until replaced',
        state: 'active',
      }
      await db.addIssuedGrant(deploymentId, grant)
      return { ...credentials, grant }
    },
    onSuccess: () => client.invalidateQueries({ queryKey: deploymentKeys.mock(deploymentId) }),
  })
}

export function useRevokeGrant(deploymentId: string) {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (grantId: string) => db.revokeGrant(deploymentId, grantId),
    onSuccess: () => client.invalidateQueries({ queryKey: deploymentKeys.mock(deploymentId) }),
  })
}

export function useSwitchOffer(deploymentId: string) {
  const orgId = useOrgId()
  const client = useQueryClient()
  return useMutation({
    mutationFn: async (tier: string) =>
      createApi().put('/organisations/{organisation_id}/deployments/{deployment_id}/subscription', {
        path: { organisation_id: orgId, deployment_id: deploymentId },
        body: { tier },
      }),
    onSuccess: () =>
      Promise.all([
        client.invalidateQueries({ queryKey: deploymentKeys.state(deploymentId) }),
        client.invalidateQueries({ queryKey: sharedKeys.orgDeployments(orgId) }),
      ]),
  })
}

export type LogQuery = {
  q: string
  range: LogRange
  level: LogLevelFilter
}

export type LogsResult = {
  hits: Schemas.LogSearchHit[]
  errorSeries: Schemas.LogSearchResult | null
  result: Schemas.LogSearchResult | null
  unavailable: boolean
}

export function useLogs(deploymentId: string, query: LogQuery) {
  const orgId = useOrgId()
  const [minute, setMinute] = useState(() => logMinute(Date.now()))
  useEffect(() => {
    const id = setInterval(() => setMinute(logMinute(Date.now())), 60_000)
    return () => clearInterval(id)
  }, [])
  const floor = levelFloor(query.level)
  return useQuery({
    queryKey: [...deploymentKeys.logsAll, orgId, deploymentId, query.range, query.q, floor, minute],
    queryFn: async ({ signal }): Promise<LogsResult> => {
      const window = logWindow(query.range, minute)
      const search = (level_floor: string) =>
        createApi(signal).get('/organisations/{organisation_id}/logs/search', {
          path: { organisation_id: orgId },
          query: {
            from: new Date(window.from).toISOString(),
            to: new Date(window.to).toISOString(),
            level_floor,
            q: query.q || undefined,
            deployment_id: deploymentId,
          },
        })
      try {
        const [result, errorSeries] = await Promise.all([
          search(floor),
          floor === 'error' ? Promise.resolve(null) : search('error'),
        ])
        return { hits: result.hits, result, errorSeries: errorSeries ?? result, unavailable: false }
      } catch (error) {
        if (isApiError(error) && error.status === 409) {
          return { hits: [], result: null, errorSeries: null, unavailable: true }
        }
        throw error
      }
    },
    enabled: Boolean(orgId && deploymentId),
    placeholderData: keepPreviousData,
    retry: false,
  })
}

export type Connection =
  | { state: 'connecting' }
  | { state: 'live' }
  | { state: 'reconnecting' }
  | { state: 'paused' }
  | { state: 'stopped'; why: string }

export function useLogStream(deploymentId: string, minutes: number, running: boolean) {
  const orgId = useOrgId()
  const streamKey = `${orgId}|${deploymentId}|${minutes}`
  const [received, setReceived] = useState<{ key: string; lines: StreamLine[] }>({
    key: streamKey,
    lines: [],
  })
  const [following, setFollowing] = useState<Connection>({ state: 'connecting' })
  const held = useRef<{ key: string; lines: StreamLine[] }>({ key: streamKey, lines: [] })

  useEffect(() => {
    if (!orgId || !deploymentId || !running) return
    if (held.current.key !== streamKey) held.current = { key: streamKey, lines: [] }
    const controller = new AbortController()
    let stopped = false
    let attempt = 0
    let openedAt: number | null = null
    const onLines = (arriving: StreamLine[]) => {
      const fresh = dropOverlap(held.current.lines, arriving)
      if (fresh.length === 0) return
      held.current = { key: streamKey, lines: keepRecent(held.current.lines, fresh) }
      setReceived(held.current)
    }
    const follow = async () => {
      while (!stopped) {
        setFollowing(attempt === 0 ? { state: 'connecting' } : { state: 'reconnecting' })
        try {
          const token = await getAccessToken()
          const outcome = await readLogStream({
            url: `${appConfig().apiUrl}/organisations/${orgId}/deployments/${deploymentId}/logs?since_minutes=${minutes}`,
            token: token ?? '',
            signal: controller.signal,
            onLines,
            onOpen: () => {
              openedAt = Date.now()
              setFollowing({ state: 'live' })
            },
          })
          if (stopped) return
          const why = whyNotReopened(outcome)
          if (why !== null) {
            setFollowing({ state: 'stopped', why })
            return
          }
        } catch (cause) {
          if (stopped || controller.signal.aborted) return
          if (cause instanceof StreamRefused) {
            setFollowing({ state: 'stopped', why: whyRefused(cause.status) })
            return
          }
        }
        attempt = attemptAfter(attempt, openedAt === null ? null : Date.now() - openedAt)
        openedAt = null
        try {
          await sleep(backoffMs(attempt), controller.signal)
        } catch {
          return
        }
      }
    }
    void follow()
    return () => {
      stopped = true
      controller.abort()
    }
  }, [orgId, deploymentId, minutes, running, streamKey])

  const connection: Connection = running ? following : { state: 'paused' }
  const lines = received.key === streamKey ? received.lines : []
  return { lines, connection }
}

export type TracesWindow = { from: number; to: number }

export function useTraces(deploymentId: string) {
  const orgId = useOrgId()
  const [minute, setMinute] = useState(() => usageMinute(Date.now()))
  useEffect(() => {
    const id = setInterval(() => setMinute(usageMinute(Date.now())), 60_000)
    return () => clearInterval(id)
  }, [])
  return useQuery({
    queryKey: [...deploymentKeys.tracesAll, orgId, deploymentId, minute],
    queryFn: async ({ signal }) => {
      const result = await createApi(signal).get('/organisations/{organisation_id}/traces/search', {
        path: { organisation_id: orgId },
        query: {
          from: new Date(minute - 3_600_000).toISOString(),
          to: new Date(minute + 60_000).toISOString(),
          deployment_id: deploymentId,
        },
      })
      return { hits: result.hits.slice(0, SEARCH_LIMIT), end: minute }
    },
    enabled: Boolean(orgId && deploymentId),
    placeholderData: keepPreviousData,
    retry: false,
  })
}

export function useTraceDetail(traceId: string | undefined) {
  const orgId = useOrgId()
  return useQuery({
    queryKey: [...deploymentKeys.tracesAll, 'detail', orgId, traceId],
    queryFn: async ({ signal }) =>
      (
        await createApi(signal).get('/organisations/{organisation_id}/traces/{trace_id}', {
          path: { organisation_id: orgId, trace_id: traceId ?? '' },
        })
      ).spans,
    enabled: Boolean(orgId && traceId),
  })
}
