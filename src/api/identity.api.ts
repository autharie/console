import { useEffect } from 'react'
import { useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query'

import type { Realm, User } from '@/domain/shared/types'
import type { SsoState } from '@/domain/identity/types'

import * as db from './mock/identity.db'
import {
  sharedKeys,
  useApplications,
  usePolicies,
  useRealms,
  useUsers,
  useWebhooks,
} from './shared.api'

export const identityKeys = {
  all: ['identity'] as const,
  orgs: ['identity', 'orgs'] as const,
  roles: ['identity', 'roles'] as const,
  defaultRoles: ['identity', 'default-roles'] as const,
  deliveries: ['identity', 'deliveries'] as const,
}

export const useIdentityUsers = useUsers
export const useIdentityApplications = useApplications
export const useIdentityOrgs = () => useQuery({ queryKey: identityKeys.orgs, queryFn: db.listOrgs })
export const useIdentityRoles = () =>
  useQuery({ queryKey: identityKeys.roles, queryFn: db.listRoles })
export const useDefaultRoles = () =>
  useQuery({ queryKey: identityKeys.defaultRoles, queryFn: db.listDefaultRoles })
export const useIdentityPolicies = usePolicies
export const useEndpoints = useWebhooks
export const useDeliveries = () =>
  useQuery({ queryKey: identityKeys.deliveries, queryFn: db.listDeliveries })

export function useRealm(realmId: string): Realm | undefined {
  return useRealms().data?.find((r) => r.id === realmId)
}

let bound: QueryClient | null = null

export function useBindIdentityClient() {
  const client = useQueryClient()
  useEffect(() => {
    bound = client
  }, [client])
}

type Key = readonly unknown[]

async function commit<T>(work: Promise<T>, keys: ReadonlyArray<Key>): Promise<T> {
  const result = await work
  await Promise.all(keys.map((queryKey) => bound?.invalidateQueries({ queryKey })))
  return result
}

const USERS_KEYS = [sharedKeys.users]
const APPS_KEYS = [sharedKeys.applications]
const ENDPOINT_KEYS = [sharedKeys.webhooks, identityKeys.deliveries]

export const createApplication = (input: db.NewApplication) =>
  commit(db.createApplication(input), APPS_KEYS)

export const createUser = (input: db.NewUser) => commit(db.createUser(input), USERS_KEYS)

export const importUsers = (rows: Parameters<typeof db.importUsers>[0], invite: boolean) =>
  commit(db.importUsers(rows, invite), USERS_KEYS)

export const setUserStatus = (id: string, status: User['status'], label: string) =>
  commit(db.setUserStatus(id, status, label), USERS_KEYS)

export const createOrg = (input: Parameters<typeof db.createOrg>[0]) =>
  commit(db.createOrg(input), [identityKeys.orgs])

export const saveOrg = (id: string, patch: Parameters<typeof db.updateOrg>[1]) =>
  commit(db.updateOrg(id, patch), [identityKeys.orgs])

export const requestSso = (id: string) =>
  commit(db.updateOrg(id, { sso: 'pending' satisfies SsoState }), [identityKeys.orgs])

export const deleteOrg = (id: string) => commit(db.removeOrg(id), [identityKeys.orgs])

export const createRole = (input: Parameters<typeof db.createRole>[0]) =>
  commit(db.createRole(input), [identityKeys.roles])

export const saveRole = (id: string, description: string, includes: string[]) =>
  commit(db.updateRole(id, description, includes), [identityKeys.roles])

export const deleteRole = (id: string) =>
  commit(db.removeRole(id), [identityKeys.roles, identityKeys.defaultRoles])

export const addDefaultRole = (name: string) =>
  commit(db.addDefaultRole(name), [identityKeys.defaultRoles])

export const removeDefaultRole = (name: string) =>
  commit(db.removeDefaultRole(name), [identityKeys.defaultRoles])

export const createPolicy = (policy: Parameters<typeof db.createPolicy>[0]) =>
  commit(db.createPolicy(policy), [sharedKeys.policies])

export const deletePolicy = (id: string) => commit(db.removePolicy(id), [sharedKeys.policies])

export const createEndpoint = (draft: db.EndpointDraft) =>
  commit(db.createEndpoint(draft), ENDPOINT_KEYS)

export const saveEndpoint = (id: string, draft: db.EndpointDraft) =>
  commit(db.updateEndpoint(id, draft), ENDPOINT_KEYS)

export const toggleEndpoint = (id: string, enabled: boolean) =>
  commit(db.setEndpointEnabled(id, enabled), ENDPOINT_KEYS)

export const deleteEndpoint = (id: string) => commit(db.removeEndpoint(id), ENDPOINT_KEYS)

export const sendTestEvent = (endpointId: string) =>
  commit(db.sendTestEvent(endpointId), ENDPOINT_KEYS)

export const replayDelivery = (id: string) => commit(db.replayDelivery(id), ENDPOINT_KEYS)

export const replayDeliveries = (ids: readonly string[]) =>
  commit(db.replayDeliveries(ids), ENDPOINT_KEYS)

export const createRealm = (realm: Realm) => commit(db.addRealm(realm), [sharedKeys.realms])
