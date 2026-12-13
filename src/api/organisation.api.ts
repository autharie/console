import { useMemo } from 'react'
import { useMutation, useQueries, useQuery, useQueryClient } from '@tanstack/react-query'

import { toAuditEvents, type AuditNames } from '@/domain/organisation/adapters/audit'
import {
  toBilling,
  toBillingSummary,
  toDeploymentsBilling,
  toInvoices,
} from '@/domain/organisation/adapters/billing'
import {
  parseApiTokens,
  parseCreatedApiToken,
  type CreatedApiToken,
} from '@/domain/organisation/adapters/api-token'
import { holdSecret } from '@/domain/organisation/adapters/pending-secret'
import { toOffers } from '@/domain/offers/adapters/offer'
import { toCredential } from '@/domain/organisation/adapters/credential'
import { toPendingInvitations } from '@/domain/organisation/adapters/invitation'
import { mcpChange } from '@/domain/organisation/adapters/mcp'
import { invitationLink } from '@/domain/organisation/adapters/invitation-link'
import { can } from '@/domain/organisation/adapters/permissions'
import { latestVersion } from '@/domain/organisation/adapters/release'
import { duplicateName, toCustomRole, type RoleDto } from '@/domain/organisation/adapters/role'
import {
  MAU_WINDOW_MINUTES,
  USAGE_DAYS,
  mauSeries,
  summariseAvailability,
  toDeploymentUsage,
  totalOf,
  usageWindow,
  withUsage,
} from '@/domain/organisation/adapters/usage'
import type { Billing, CustomRole, DeploymentUsage } from '@/domain/organisation/types'
import type { Schemas } from '@/api/api.client'
import type { Deployment, Member } from '@/domain/shared/types'
import { toRequestMask } from '@/domain/shared/adapters/permissions'
import { currentRoute, isSpaceRoute } from '@/lib/nav'
import { safeExternalUrl } from '@/lib/safe-url'

import { deploymentKeys } from './deployment.api'
import { api, createApi, isApiError } from './http'
import { queryClient } from './query-client'
import {
  listOrgDeployments,
  sharedKeys,
  useMembers,
  useMyPermissions,
  useOrganisation,
} from './shared.api'
import { readWithMasks } from './shared.masked'

export const orgKeys = {
  all: ['organisation'] as const,
  audit: (orgId: string) => ['organisation', 'audit', orgId] as const,
  invitations: (orgId: string) => ['organisation', 'invitations', orgId] as const,
  apiTokens: (orgId: string) => ['organisation', 'api-tokens', orgId] as const,
  credentials: (orgId: string) => ['organisation', 'credentials', orgId] as const,
  roles: (orgId: string) => ['organisation', 'roles', orgId] as const,
  billing: (orgId: string) => ['organisation', 'billing', orgId] as const,
  statements: (orgId: string) => ['organisation', 'statements', orgId] as const,
  statement: (orgId: string, period: string) =>
    ['organisation', 'statement', orgId, period] as const,
  activeUsers: (orgId: string, deploymentId: string) =>
    ['organisation', 'active-users', orgId, deploymentId] as const,
  quotas: (orgId: string, deploymentId: string) =>
    ['organisation', 'quotas', orgId, deploymentId] as const,
  usageMetric: (orgId: string, deploymentId: string, metric: string) =>
    ['organisation', 'usage-metric', orgId, deploymentId, metric] as const,
  availability: (orgId: string, deploymentId: string) =>
    ['organisation', 'availability', orgId, deploymentId] as const,
  realmCount: (orgId: string, deploymentId: string) =>
    ['organisation', 'realm-count', orgId, deploymentId] as const,
  latestRelease: ['organisation', 'latest-release'] as const,
  tiers: (orgId: string) => ['organisation', 'tiers', orgId] as const,
  offers: (orgId: string) => [...sharedKeys.selectableOffers, orgId] as const,
}

const SETTLING_POLL_MS = 5000
const AUDIT_PAGE_LIMIT = 1000
const AUDIT_MAX_PAGES = 5

export const currentOrgId = () => {
  const route = currentRoute()
  return isSpaceRoute(route) ? route.orgId : ''
}

const absent = (error: unknown, ...statuses: number[]) =>
  isApiError(error) && statuses.includes(error.status)

const invalidateKeys = (...keys: ReadonlyArray<readonly unknown[]>) =>
  Promise.all(keys.map((queryKey) => queryClient.invalidateQueries({ queryKey })))

const requestCreateRole = async (orgId: string, name: string, mask: bigint) =>
  (
    await api.post('/organisations/{organisation_id}/roles', {
      path: { organisation_id: orgId },
      body: { name, permissions: toRequestMask(mask) },
    })
  ).data

const requestUpgrade = async (orgId: string, deploymentId: string, version: string) =>
  (
    await api.post('/organisations/{organisation_id}/deployments/{deployment_id}/upgrade', {
      path: { organisation_id: orgId, deployment_id: deploymentId },
      body: { version },
    })
  ).data

export function useCan(orgId: string, bit: bigint) {
  const mask = useMyPermissions(orgId).data
  return can(mask, bit)
}

export const useAudit = (orgId: string) => {
  const members = useMembers(orgId)
  const deployments = useQuery({
    queryKey: sharedKeys.orgDeployments(orgId),
    queryFn: ({ signal }) => listOrgDeployments(orgId, signal),
    enabled: Boolean(orgId),
  })
  const entries = useQuery({
    queryKey: orgKeys.audit(orgId),
    queryFn: async ({ signal }): Promise<Schemas.AuditEntry[]> => {
      const rows: Schemas.AuditEntry[] = []
      let cursor: string | null | undefined
      for (let page = 0; page < AUDIT_MAX_PAGES; page += 1) {
        const response = await createApi(signal).get('/organisations/{organisation_id}/audit-log', {
          path: { organisation_id: orgId },
          query: { limit: AUDIT_PAGE_LIMIT, ...(cursor ? { cursor } : {}) },
        })
        rows.push(...response.data)
        cursor = response.next_cursor
        if (!cursor) break
      }
      return rows
    },
    enabled: Boolean(orgId),
  })
  const data = useMemo(() => {
    if (!entries.data) return undefined
    const names: AuditNames = {
      members: new Map((members.data ?? []).map((m) => [m.userId, m.name])),
      deployments: new Map((deployments.data ?? []).map((d) => [d.id, d.name])),
    }
    return toAuditEvents(entries.data, names, Date.now())
  }, [entries.data, members.data, deployments.data])
  return {
    data,
    isLoading: entries.isLoading || members.isLoading,
    error: entries.error ?? members.error,
    refetch: entries.refetch,
  }
}

export const useInvitations = (orgId: string) =>
  useQuery({
    queryKey: orgKeys.invitations(orgId),
    queryFn: async ({ signal }) => {
      const response = await createApi(signal).get('/organisations/{organisation_id}/invitations', {
        path: { organisation_id: orgId },
      })
      return toPendingInvitations(response.data, Date.now())
    },
    enabled: Boolean(orgId),
  })

export const useApiTokens = (orgId: string) =>
  useQuery({
    queryKey: orgKeys.apiTokens(orgId),
    queryFn: async ({ signal }) =>
      parseApiTokens(
        await createApi(signal).get('/organisations/{organisation_id}/api-tokens', {
          path: { organisation_id: orgId },
        })
      ),
    enabled: Boolean(orgId),
  })

export const useCredentials = (orgId: string) =>
  useQuery({
    queryKey: orgKeys.credentials(orgId),
    queryFn: async ({ signal }) => {
      const response = await createApi(signal).get(
        '/organisations/{organisation_id}/cloud-credentials',
        { path: { organisation_id: orgId } }
      )
      const now = Date.now()
      return response.map((dto) => toCredential(dto, now))
    },
    enabled: Boolean(orgId),
  })

export const useCustomRoles = (orgId: string) => {
  const members = useMembers(orgId)
  const roles = useQuery({
    queryKey: orgKeys.roles(orgId),
    queryFn: async ({ signal }) =>
      (
        await readWithMasks<{ data: RoleDto[] }>({
          path: '/organisations/{organisation_id}/roles',
          params: { organisation_id: orgId },
          signal,
        })
      ).data,
    enabled: Boolean(orgId),
  })
  const data = useMemo<CustomRole[] | undefined>(
    () => roles.data?.map((dto) => toCustomRole(dto, members.data ?? [])),
    [roles.data, members.data]
  )
  return {
    data,
    isLoading: roles.isLoading,
    error: roles.error,
    refetch: roles.refetch,
  }
}

export const useBilling = (orgId: string) => {
  const account = useQuery({
    queryKey: orgKeys.billing(orgId),
    queryFn: async ({ signal }): Promise<Schemas.BillingAccountResponse | null> => {
      try {
        return await createApi(signal).get('/organisations/{organisation_id}/billing/account', {
          path: { organisation_id: orgId },
        })
      } catch (error) {
        if (absent(error, 404, 503)) return null
        throw error
      }
    },
    enabled: Boolean(orgId),
  })
  const organisation = useOrganisation(orgId)
  const data = useMemo<Billing | undefined>(
    () =>
      account.data !== undefined && organisation.data
        ? toBilling(account.data, organisation.data.plan)
        : undefined,
    [account.data, organisation.data]
  )
  return {
    data,
    account: account.data,
    organisation: organisation.data,
    isLoading: account.isLoading || organisation.isLoading,
    error: account.error ?? organisation.error,
    refetch: account.refetch,
  }
}

/** What each deployment of the organisation is subscribed to, read from its own subscription. */
export const useDeploymentsBilling = (orgId: string) => {
  const list = useQuery({
    queryKey: sharedKeys.orgDeployments(orgId),
    queryFn: ({ signal }) => listOrgDeployments(orgId, signal),
    enabled: Boolean(orgId),
  })
  const deployments = list.data
  const subscriptions = useQueries({
    queries: (deployments ?? []).map((deployment) => ({
      queryKey: deploymentKeys.subscription(deployment.id),
      queryFn: async ({
        signal,
      }: {
        signal: AbortSignal
      }): Promise<Schemas.SubscriptionResponse | null> => {
        try {
          return await createApi(signal).get(
            '/organisations/{organisation_id}/deployments/{deployment_id}/subscription',
            { path: { organisation_id: orgId, deployment_id: deployment.id } }
          )
        } catch (error) {
          if (absent(error, 404)) return null
          throw error
        }
      },
    })),
  })
  const settled = deployments !== undefined && subscriptions.every((query) => !query.isLoading)
  const data = useMemo(
    () =>
      settled && deployments
        ? toDeploymentsBilling(
            deployments,
            new Map(deployments.map((d, index) => [d.id, subscriptions[index]?.data ?? null]))
          )
        : undefined,
    [settled, deployments, subscriptions]
  )
  return {
    data,
    isLoading: list.isLoading || subscriptions.some((query) => query.isLoading),
    error: list.error ?? subscriptions.find((query) => query.error)?.error ?? null,
  }
}

export const useStatements = (orgId: string) => {
  const list = useQuery({
    queryKey: orgKeys.statements(orgId),
    queryFn: async ({ signal }) =>
      createApi(signal).get('/organisations/{organisation_id}/billing/statements', {
        path: { organisation_id: orgId },
      }),
    enabled: Boolean(orgId),
  })
  const period = list.data?.current_period
  const current = useQuery({
    queryKey: orgKeys.statement(orgId, period ?? ''),
    queryFn: async ({ signal }) => {
      try {
        return await createApi(signal).get(
          '/organisations/{organisation_id}/billing/statements/{period}',
          { path: { organisation_id: orgId, period: period ?? '' } }
        )
      } catch (error) {
        if (absent(error, 404)) return null
        throw error
      }
    },
    enabled: Boolean(orgId && period),
  })
  const data = useMemo(
    () =>
      list.data && period
        ? {
            invoices: toInvoices(list.data.data),
            summary: toBillingSummary(period, current.data),
          }
        : undefined,
    [list.data, period, current.data]
  )
  return {
    data,
    isLoading: list.isLoading || current.isLoading,
    error: list.error ?? current.error,
  }
}

export const useLatestRelease = () =>
  useQuery({
    queryKey: orgKeys.latestRelease,
    queryFn: async ({ signal }) => {
      const response = await createApi(signal).get('/releases/{kind}', {
        path: { kind: 'ferriskey' },
      })
      return latestVersion(response.data)
    },
  })

export const useOrgTiers = (orgId: string) =>
  useQuery({
    queryKey: orgKeys.tiers(orgId),
    queryFn: async ({ signal }) =>
      (
        await createApi(signal).get('/organisations/{organisation_id}/billing/tiers', {
          path: { organisation_id: orgId },
        })
      ).data,
    enabled: Boolean(orgId),
  })

export const useOrganisationOffers = (orgId: string) =>
  useQuery({
    queryKey: orgKeys.offers(orgId),
    queryFn: async ({ signal }) =>
      toOffers(
        (
          await createApi(signal).get('/organisations/{organisation_id}/billing/offers', {
            path: { organisation_id: orgId },
          })
        ).data
      ),
    enabled: Boolean(orgId),
  })

export const useProviders = () =>
  useQuery({
    queryKey: ['providers'] as const,
    queryFn: async ({ signal }) => (await createApi(signal).get('/providers')).data,
  })

export function useOrgMembers(orgId: string) {
  const members = useMembers(orgId)
  return {
    data: members.data as Member[] | undefined,
    isLoading: members.isLoading,
    error: members.error,
    refetch: members.refetch,
  }
}

type UsagePiece =
  | { id: string; kind: 'active'; value: number | null | undefined }
  | { id: string; kind: 'quotas'; value: Schemas.DeploymentQuotaView[] }
  | { id: string; kind: 'realms'; value: number }

const combineUsage = (results: Array<{ data: UsagePiece | undefined }>) => {
  const active = new Map<string, number | null | undefined>()
  const quotas = new Map<string, Schemas.DeploymentQuotaView[]>()
  const realms = new Map<string, number>()
  for (const { data } of results) {
    if (!data) continue
    if (data.kind === 'active') active.set(data.id, data.value)
    else if (data.kind === 'quotas') quotas.set(data.id, data.value)
    else realms.set(data.id, data.value)
  }
  const usage = new Map<string, DeploymentUsage>()
  for (const id of new Set([...active.keys(), ...quotas.keys()]))
    usage.set(id, toDeploymentUsage(active.get(id), quotas.get(id)))
  return { usage, realms }
}

export function useOrgDeployments(orgId: string) {
  const base = useQuery({
    queryKey: sharedKeys.orgDeployments(orgId),
    queryFn: ({ signal }) => listOrgDeployments(orgId, signal),
    enabled: Boolean(orgId),
    refetchInterval: (query) =>
      query.state.data?.some((d) => d.status === 'in') ? SETTLING_POLL_MS : false,
  })
  const running = (base.data ?? []).filter((d) => d.status === 'ok')
  const pieces = useQueries({
    queries: running.flatMap((d) => [
      {
        queryKey: orgKeys.activeUsers(orgId, d.id),
        queryFn: async ({ signal }: { signal: AbortSignal }): Promise<UsagePiece> => {
          const response = await createApi(signal).get(
            '/organisations/{organisation_id}/deployments/{deployment_id}/active-users',
            {
              path: { organisation_id: orgId, deployment_id: d.id },
              query: { window_minutes: MAU_WINDOW_MINUTES },
            }
          )
          return { id: d.id, kind: 'active', value: response.data.active_users }
        },
        retry: false,
      },
      {
        queryKey: orgKeys.quotas(orgId, d.id),
        queryFn: async ({ signal }: { signal: AbortSignal }): Promise<UsagePiece> => {
          const response = await createApi(signal).get(
            '/organisations/{organisation_id}/deployments/{deployment_id}/quotas',
            { path: { organisation_id: orgId, deployment_id: d.id } }
          )
          return { id: d.id, kind: 'quotas', value: response.data }
        },
        retry: false,
      },
      {
        queryKey: orgKeys.realmCount(orgId, d.id),
        queryFn: async ({ signal }: { signal: AbortSignal }): Promise<UsagePiece> => {
          try {
            const response = await createApi(signal).get(
              '/organisations/{organisation_id}/deployments/{deployment_id}/branding/realms',
              { path: { organisation_id: orgId, deployment_id: d.id } }
            )
            return { id: d.id, kind: 'realms', value: response.data.length }
          } catch (error) {
            if (absent(error, 403, 409)) return { id: d.id, kind: 'realms', value: 0 }
            throw error
          }
        },
        retry: false,
      },
    ]),
    combine: combineUsage,
  })
  const data = useMemo<Deployment[] | undefined>(
    () => base.data?.map((d) => withUsage(d, pieces.usage.get(d.id), pieces.realms.get(d.id))),
    [base.data, pieces]
  )
  return { data, isLoading: base.isLoading, error: base.error, refetch: base.refetch }
}

export function useOrgUsageSeries(orgId: string, deployments: ReadonlyArray<Deployment>) {
  const running = deployments.filter((d) => d.status === 'ok')
  const metrics = ['active_users', 'logins', 'token_events'] as const
  const results = useQueries({
    queries: running.flatMap((d) =>
      metrics.map((metric) => ({
        queryKey: orgKeys.usageMetric(orgId, d.id, metric),
        queryFn: async ({ signal }: { signal: AbortSignal }) => {
          const response = await createApi(signal).get(
            '/organisations/{organisation_id}/deployments/{deployment_id}/usage-metrics/{metric}',
            {
              path: { organisation_id: orgId, deployment_id: d.id, metric },
              query: usageWindow(Date.now(), USAGE_DAYS),
            }
          )
          return { id: d.id, metric, buckets: response.data }
        },
        retry: false,
        staleTime: 5 * 60_000,
      }))
    ),
    combine: (all) => ({
      rows: all.flatMap((r) => (r.data ? [r.data] : [])),
      isLoading: all.some((r) => r.isLoading),
    }),
  })
  return useMemo(() => {
    const totals = new Map<string, { signIns: number; tokens: number }>()
    for (const row of results.rows) {
      const entry = totals.get(row.id) ?? { signIns: 0, tokens: 0 }
      if (row.metric === 'logins') entry.signIns = totalOf(row.buckets)
      if (row.metric === 'token_events') entry.tokens = totalOf(row.buckets)
      totals.set(row.id, entry)
    }
    return {
      points: mauSeries(
        results.rows.filter((r) => r.metric === 'active_users').map((r) => r.buckets)
      ),
      totals,
      isLoading: results.isLoading,
    }
  }, [results])
}

export function useOrgAvailability(orgId: string, deployments: ReadonlyArray<Deployment>) {
  const running = deployments.filter((d) => d.status === 'ok')
  const results = useQueries({
    queries: running.map((d) => ({
      queryKey: orgKeys.availability(orgId, d.id),
      queryFn: async ({ signal }: { signal: AbortSignal }) =>
        (
          await createApi(signal).get(
            '/organisations/{organisation_id}/deployments/{deployment_id}/availability',
            {
              path: { organisation_id: orgId, deployment_id: d.id },
              query: { days: USAGE_DAYS },
            }
          )
        ).data,
      retry: false,
      staleTime: 5 * 60_000,
    })),
    combine: (all) => ({
      histories: all.flatMap((r) => (r.data ? [r.data] : [])),
      isLoading: all.some((r) => r.isLoading),
    }),
  })
  return useMemo(
    () => ({ data: summariseAvailability(results.histories), isLoading: results.isLoading }),
    [results]
  )
}

type InviteInput = { orgId: string; emails: string[]; roleId?: string }
export type SentInvitation = { email: string; link: string }
export type InviteOutcome = {
  sent: SentInvitation[]
  failed: Array<{ email: string; message: string }>
}

export const useAddInvitations = () => {
  const client = useQueryClient()
  return useMutation({
    mutationFn: async (v: InviteInput): Promise<InviteOutcome> => {
      const settled = await Promise.allSettled(
        v.emails.map((email) =>
          api.post('/organisations/{organisation_id}/invitations', {
            path: { organisation_id: v.orgId },
            body: { email, roles: v.roleId ? [v.roleId] : [] },
          })
        )
      )
      const outcome: InviteOutcome = { sent: [], failed: [] }
      settled.forEach((result, i) => {
        if (result.status === 'fulfilled')
          outcome.sent.push({
            email: v.emails[i],
            link: invitationLink(window.location.origin, result.value.token),
          })
        else
          outcome.failed.push({
            email: v.emails[i],
            message: result.reason instanceof Error ? result.reason.message : 'Invitation failed',
          })
      })
      return outcome
    },
    gcTime: 0,
    onSuccess: (_outcome, v) =>
      Promise.all([
        client.invalidateQueries({ queryKey: orgKeys.invitations(v.orgId) }),
        client.invalidateQueries({ queryKey: sharedKeys.orgMembers(v.orgId) }),
      ]),
  })
}

export const useAcceptInvitation = () => {
  const client = useQueryClient()
  return useMutation({
    mutationFn: async (token: string): Promise<Schemas.Member> =>
      (await api.post('/invitations/accept', { body: { token } })).data,
    gcTime: 0,
    onSuccess: () => client.invalidateQueries({ queryKey: sharedKeys.organisations }),
  })
}

export const useCreateApiToken = () => {
  const client = useQueryClient()
  return useMutation({
    mutationFn: async (v: {
      orgId: string
      name: string
      roleId: string
      expiresInDays: number | null
    }): Promise<CreatedApiToken> =>
      parseCreatedApiToken(
        await createApi().post('/organisations/{organisation_id}/api-tokens', {
          path: { organisation_id: v.orgId },
          body: { name: v.name, role_id: v.roleId, expires_in_days: v.expiresInDays },
        })
      ),
    gcTime: 0,
    onSuccess: (created, v) => {
      holdSecret(v.orgId, created.secret)
      return client.invalidateQueries({ queryKey: orgKeys.apiTokens(v.orgId) })
    },
  })
}

export const useRevokeApiToken = () => {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (v: { orgId: string; tokenId: string }) =>
      createApi().delete('/organisations/{organisation_id}/api-tokens/{token_id}', {
        path: { organisation_id: v.orgId, token_id: v.tokenId },
      }),
    onSuccess: (_done, v) => client.invalidateQueries({ queryKey: orgKeys.apiTokens(v.orgId) }),
  })
}

export const useConnectProvider = () => {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (v: { orgId: string; body: Schemas.RegisterCloudCredentialRequest }) =>
      api.post('/organisations/{organisation_id}/cloud-credentials', {
        path: { organisation_id: v.orgId },
        body: v.body,
      }),
    onSuccess: (_created, v) =>
      client.invalidateQueries({ queryKey: orgKeys.credentials(v.orgId) }),
  })
}

export const useAddCustomRole = () => {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (v: { orgId: string; name: string; mask: bigint }) =>
      requestCreateRole(v.orgId, v.name, v.mask),
    onSuccess: (_created, v) => client.invalidateQueries({ queryKey: orgKeys.roles(v.orgId) }),
  })
}

export const useUpdateCard = () =>
  useMutation({
    mutationFn: async (orgId: string) => {
      const response = await api.post(
        '/organisations/{organisation_id}/billing/payment-method-session',
        { path: { organisation_id: orgId } }
      )
      const url = safeExternalUrl(response.url)
      if (!url) throw new Error('The payment page could not be opened')
      return url
    },
  })

type BillingAccountInput = { orgId: string; body: Schemas.BillingAccountRequest }

export const usePutBillingAccount = () => {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (v: BillingAccountInput) =>
      api.put('/organisations/{organisation_id}/billing/account', {
        path: { organisation_id: v.orgId },
        body: v.body,
      }),
    onSuccess: (_saved, v) => client.invalidateQueries({ queryKey: orgKeys.billing(v.orgId) }),
  })
}

export const useSetOrganisationMcp = () => {
  const client = useQueryClient()
  return useMutation({
    mutationFn: async (v: { orgId: string; enabled: boolean }) =>
      (
        await createApi().patch('/organisations/{organisation_id}', {
          path: { organisation_id: v.orgId },
          body: mcpChange(v.enabled),
        })
      ).data,
    onSettled: async (_data, _error, v) => {
      await Promise.all([
        client.invalidateQueries({ queryKey: sharedKeys.organisation(v.orgId) }),
        client.invalidateQueries({ queryKey: sharedKeys.organisations }),
      ])
    },
  })
}

export const upgradeDeployments = (
  orgId: string,
  targets: ReadonlyArray<Deployment>,
  version: string
) =>
  Promise.allSettled(targets.map((d) => requestUpgrade(orgId, d.id, version))).then(
    async (results) => {
      await queryClient.invalidateQueries({ queryKey: sharedKeys.orgDeployments(orgId) })
      return results.map((result, i) => ({
        name: targets[i].name,
        message:
          result.status === 'rejected'
            ? result.reason instanceof Error
              ? result.reason.message
              : 'Upgrade failed'
            : null,
      }))
    }
  )

export const orgActions = {
  removeMember: async (orgId: string, userId: string) => {
    await api.delete('/organisations/{organisation_id}/members/{user_id}', {
      path: { organisation_id: orgId, user_id: userId },
    })
    await invalidateKeys(
      sharedKeys.orgMembers(orgId),
      orgKeys.invitations(orgId),
      orgKeys.roles(orgId)
    )
  },
  revokeInvitation: async (orgId: string, id: string) => {
    await api.delete('/organisations/{organisation_id}/invitations/{invitation_id}', {
      path: { organisation_id: orgId, invitation_id: id },
    })
    await invalidateKeys(orgKeys.invitations(orgId))
  },
  removeCredential: async (orgId: string, id: string) => {
    await api.delete('/organisations/{organisation_id}/cloud-credentials/{credential_id}', {
      path: { organisation_id: orgId, credential_id: id },
    })
    await invalidateKeys(orgKeys.credentials(orgId))
  },
  deleteCustomRole: async (orgId: string, id: string) => {
    await api.delete('/organisations/{organisation_id}/roles/{role_id}', {
      path: { organisation_id: orgId, role_id: id },
    })
    await invalidateKeys(orgKeys.roles(orgId), sharedKeys.orgMembers(orgId))
  },
  duplicateCustomRole: async (orgId: string, role: CustomRole) => {
    const taken = queryClient.getQueryData<RoleDto[]>(orgKeys.roles(orgId))?.map((r) => r.name)
    await requestCreateRole(orgId, duplicateName(role.name, taken ?? []), role.mask)
    await invalidateKeys(orgKeys.roles(orgId))
  },
  peekInvitation: (orgId: string, id: string) =>
    queryClient
      .getQueryData<ReturnType<typeof toPendingInvitations>>(orgKeys.invitations(orgId))
      ?.find((i) => i.id === id),
  peekCredential: (orgId: string, id: string) =>
    queryClient
      .getQueryData<Array<ReturnType<typeof toCredential>>>(orgKeys.credentials(orgId))
      ?.find((c) => c.id === id),
  peekRole: (orgId: string, id: string) => {
    const role = queryClient.getQueryData<RoleDto[]>(orgKeys.roles(orgId))?.find((r) => r.id === id)
    const members = queryClient.getQueryData<Member[]>(sharedKeys.orgMembers(orgId)) ?? []
    return role ? toCustomRole(role, members) : undefined
  },
  peekMember: (orgId: string, userId: string) =>
    queryClient
      .getQueryData<Member[]>(sharedKeys.orgMembers(orgId))
      ?.find((m) => m.userId === userId),
  peekDeployments: (orgId: string) =>
    queryClient.getQueryData<Deployment[]>(sharedKeys.orgDeployments(orgId)) ?? [],
  peekLatestVersion: () => queryClient.getQueryData<string | null>(orgKeys.latestRelease) ?? null,
}
