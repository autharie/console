import { useQuery } from '@tanstack/react-query'

import { toOrganisationRevenueView } from '@/domain/platform/adapters/organisation-revenue'
import { createApi } from './http'

export const organisationRevenueKey = (organisationId: string) =>
  ['platform', 'organisation-revenue', organisationId] as const

export const useOrganisationRevenue = (organisationId: string, enabled = true) =>
  useQuery({
    queryKey: organisationRevenueKey(organisationId),
    enabled: enabled && organisationId !== '',
    queryFn: async ({ signal }) =>
      toOrganisationRevenueView(
        (
          await createApi(signal).get('/platform/organisations/{organisation_id}/revenue', {
            path: { organisation_id: organisationId },
          })
        ).data
      ),
  })
