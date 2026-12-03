import type { Deployment, Organisation, Realm } from '@/domain/shared/types'

import { queryClient } from './query-client'
import { sharedKeys } from './shared.keys'

export const cachedOrganisations = () =>
  queryClient.getQueryData<Organisation[]>(sharedKeys.organisations) ?? []

export const cachedDeployments = () =>
  queryClient
    .getQueriesData<Deployment[]>({ queryKey: sharedKeys.deployments })
    .flatMap(([, rows]) => rows ?? [])

export const cachedRealms = () =>
  queryClient
    .getQueriesData<Realm[]>({ queryKey: sharedKeys.realms })
    .flatMap(([, rows]) => rows ?? [])
