import { useMemo } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { toCreateRequest, toThread, toTicket } from '@/domain/support/adapters/ticket'
import { collectAll } from '@/domain/platform/adapters/cursor'
import type { Schemas } from '@/api/api.client'
import type { NewTicketInput, Ticket } from '@/domain/support/types'

import { createApi } from './http'
import { usePlatformTenants } from './platform.api'
import { useDeployments, useOrganisations } from './shared.api'

const PAGE_LIMIT = 100

export const supportKeys = {
  all: ['support'] as const,
  orgTickets: (orgId: string) => ['support', 'org', orgId] as const,
  thread: (orgId: string, id: string) => ['support', 'thread', orgId, id] as const,
  staff: (orgIds: readonly string[]) => ['support', 'staff', ...orgIds] as const,
}

const fetchViews = (orgId: string, signal?: AbortSignal): Promise<Schemas.TicketView[]> =>
  collectAll(async (cursor) => {
    const response = await createApi(signal).get(
      '/organisations/{organisation_id}/support/tickets',
      {
        path: { organisation_id: orgId },
        query: { limit: PAGE_LIMIT, cursor },
      }
    )
    return { data: response.data, next_cursor: response.next_cursor }
  })

const useDeploymentNames = () => {
  const deployments = useDeployments().data
  return useMemo(() => new Map((deployments ?? []).map((d) => [d.id, d.name])), [deployments])
}

export function useTickets(orgId: string) {
  const organisations = useOrganisations().data
  const deploymentNames = useDeploymentNames()
  const query = useQuery({
    queryKey: supportKeys.orgTickets(orgId),
    queryFn: ({ signal }) => fetchViews(orgId, signal),
    enabled: Boolean(orgId),
  })
  const orgName = organisations?.find((o) => o.id === orgId)?.name ?? ''
  const data = useMemo(
    () =>
      query.data?.map((view) =>
        toTicket(view, {
          orgId,
          orgName,
          deploymentName: view.deployment_id ? deploymentNames.get(view.deployment_id) : undefined,
        })
      ),
    [query.data, orgId, orgName, deploymentNames]
  )
  return { data, isPending: query.isPending }
}

export const useSupportWaiting = (orgId: string) => {
  const query = useQuery({
    queryKey: supportKeys.orgTickets(orgId),
    queryFn: ({ signal }) => fetchViews(orgId, signal),
    enabled: Boolean(orgId),
    select: (views) => views.filter((view) => view.status === 'wait').length,
  })
  return { data: query.data ?? 0 }
}

type StaffViews = Array<{ orgId: string; views: Schemas.TicketView[] }>

async function fetchAllOrgs(orgIds: readonly string[], signal?: AbortSignal): Promise<StaffViews> {
  const settled = await Promise.allSettled(
    orgIds.map(async (orgId) => ({ orgId, views: await fetchViews(orgId, signal) }))
  )
  return settled.flatMap((result) => (result.status === 'fulfilled' ? [result.value] : []))
}

export function useStaffTickets(enabled = true) {
  const tenants = usePlatformTenants().data
  const orgIds = useMemo(() => (tenants ?? []).map((t) => t.id), [tenants])
  const query = useQuery({
    queryKey: supportKeys.staff(orgIds),
    queryFn: ({ signal }) => fetchAllOrgs(orgIds, signal),
    enabled: enabled && tenants !== undefined,
  })
  const data = useMemo(() => {
    if (!query.data || !tenants) return undefined
    const names = new Map(tenants.map((t) => [t.id, t.name]))
    return query.data
      .flatMap(({ orgId, views }) =>
        views.map((view) => toTicket(view, { orgId, orgName: names.get(orgId) ?? orgId }))
      )
      .sort((a, b) => b.createdAt - a.createdAt)
  }, [query.data, tenants])
  return { data, isPending: query.isPending }
}

export function useTicket(orgId: string | undefined, ticketId: string) {
  const organisations = useOrganisations().data
  const deploymentNames = useDeploymentNames()
  const staff = useStaffTickets(orgId === undefined)
  const staffTicket = orgId === undefined ? staff.data?.find((t) => t.id === ticketId) : undefined
  const resolvedOrg = orgId ?? staffTicket?.orgId ?? ''
  const query = useQuery({
    queryKey: supportKeys.thread(resolvedOrg, ticketId),
    enabled: Boolean(resolvedOrg),
    queryFn: async ({ signal }) =>
      (
        await createApi(signal).get(
          '/organisations/{organisation_id}/support/tickets/{ticket_id}',
          {
            path: { organisation_id: resolvedOrg, ticket_id: ticketId },
          }
        )
      ).data,
  })
  const orgName =
    staffTicket?.orgName ?? organisations?.find((o) => o.id === resolvedOrg)?.name ?? ''
  const data = useMemo(() => {
    if (!query.data) return query.isError ? null : undefined
    const id = query.data.ticket.deployment_id
    return toThread(query.data, {
      orgId: resolvedOrg,
      orgName,
      deploymentName: id ? deploymentNames.get(id) : undefined,
    })
  }, [query.data, query.isError, resolvedOrg, orgName, deploymentNames])
  const waitingForOrg = orgId === undefined && staff.isPending
  const missing = orgId === undefined && !staff.isPending && !staffTicket
  return {
    data: missing ? null : data,
    isPending: waitingForOrg || (!missing && data === undefined),
  }
}

const useInvalidate = () => {
  const client = useQueryClient()
  return () => client.invalidateQueries({ queryKey: supportKeys.all })
}

export const useCreateTicket = () => {
  const invalidate = useInvalidate()
  return useMutation({
    mutationFn: async (input: NewTicketInput): Promise<Ticket> => {
      const response = await createApi().post('/organisations/{organisation_id}/support/tickets', {
        path: { organisation_id: input.orgId },
        body: toCreateRequest(input),
      })
      return toThread(response.data, {
        orgId: input.orgId,
        orgName: input.orgName,
        deploymentName: input.deploymentName,
      })
    },
    onSuccess: invalidate,
  })
}

type TicketRef = { orgId: string; id: string }

export const useReplyTicket = () => {
  const invalidate = useInvalidate()
  return useMutation({
    mutationFn: async ({ orgId, id, text }: TicketRef & { text: string }) =>
      (
        await createApi().post(
          '/organisations/{organisation_id}/support/tickets/{ticket_id}/messages',
          {
            path: { organisation_id: orgId, ticket_id: id },
            body: { body: text.trim() },
          }
        )
      ).data,
    onSuccess: invalidate,
  })
}

export const useResolveTicket = () => {
  const invalidate = useInvalidate()
  return useMutation({
    mutationFn: async ({ orgId, id }: TicketRef) =>
      (
        await createApi().post(
          '/organisations/{organisation_id}/support/tickets/{ticket_id}/resolve',
          {
            path: { organisation_id: orgId, ticket_id: id },
          }
        )
      ).data,
    onSuccess: invalidate,
  })
}

export const useReopenTicket = () => {
  const invalidate = useInvalidate()
  return useMutation({
    mutationFn: async ({ orgId, id }: TicketRef) =>
      (
        await createApi().post(
          '/organisations/{organisation_id}/support/tickets/{ticket_id}/reopen',
          {
            path: { organisation_id: orgId, ticket_id: id },
          }
        )
      ).data,
    onSuccess: invalidate,
  })
}
