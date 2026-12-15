import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useParams } from '@tanstack/react-router'

import {
  parseCustomDomain,
  parseCustomDomains,
  type CustomDomain,
} from '@/domain/branding/adapters/custom-domain'
import { smtpBodyFromValues } from '@/domain/branding/adapters/smtp'
import type { EmailValues } from '@/domain/branding/pages/ui/email-page'

import { createApi } from './http'
import { useRealms } from './shared.api'

export const brandingKeys = {
  smtp: ['branding', 'smtp'] as const,
  domains: ['branding', 'domains'] as const,
}

type ApiScope = { orgId: string; deploymentId: string; realm: string }

export type BrandingScope = {
  orgId: string
  deploymentId: string
  realmId: string
  realm: string | null
  loading: boolean
  key: string
}

export function useBrandingScope(): BrandingScope {
  const params = useParams({ strict: false })
  const realms = useRealms()
  const orgId = params.orgId ?? ''
  const deploymentId = params.deploymentId ?? ''
  const realmId = params.realmId ?? ''
  const realm = realms.data?.find((r) => r.id === realmId)?.name ?? null
  return {
    orgId,
    deploymentId,
    realmId,
    realm,
    loading: realms.data === undefined && realms.error == null,
    key: `${deploymentId}/${realmId}`,
  }
}

const apiScopeOf = (scope: BrandingScope): ApiScope | null =>
  scope.realm ? { orgId: scope.orgId, deploymentId: scope.deploymentId, realm: scope.realm } : null

const pathOf = (scope: ApiScope) => ({
  organisation_id: scope.orgId,
  deployment_id: scope.deploymentId,
  realm: scope.realm,
})

const SMTP_PATH =
  '/organisations/{organisation_id}/deployments/{deployment_id}/branding/{realm}/smtp'
const DOMAINS_PATH = '/organisations/{organisation_id}/deployments/{deployment_id}/domains'
const DOMAIN_PATH = `${DOMAINS_PATH}/{domain_id}`
const SMTP_POLL_MS = 3000
const PORT_MAX = 65535
const VERIFY_DOMAIN_PATH =
  '/organisations/{organisation_id}/deployments/{deployment_id}/domains/{domain_id}/verify'

export const useSmtp = () => {
  const scope = useBrandingScope()
  const api = apiScopeOf(scope)
  return useQuery({
    queryKey: [...brandingKeys.smtp, scope.key, scope.realm],
    enabled: api !== null,
    queryFn: async ({ signal }) => {
      if (!api) return null
      return (await createApi(signal).get(SMTP_PATH, { path: pathOf(api) })).data ?? null
    },
    refetchInterval: (query) =>
      query.state.data?.state.phase === 'Pending' ? SMTP_POLL_MS : false,
  })
}

export const useSaveSmtp = () => {
  const client = useQueryClient()
  const api = apiScopeOf(useBrandingScope())
  return useMutation({
    mutationFn: async (values: EmailValues) => {
      if (!api) throw new Error('This realm is not known by the API. Reload and try again.')
      const body = smtpBodyFromValues(values)
      if (!Number.isInteger(body.port) || body.port < 1 || body.port > PORT_MAX)
        throw new Error('Port must be a number between 1 and 65535')
      return (await createApi().put(SMTP_PATH, { path: pathOf(api), body })).data
    },
    onSuccess: () => client.invalidateQueries({ queryKey: brandingKeys.smtp }),
  })
}

export const useRemoveSmtp = () => {
  const client = useQueryClient()
  const api = apiScopeOf(useBrandingScope())
  return useMutation({
    mutationFn: async () => {
      if (api) await createApi().delete(SMTP_PATH, { path: pathOf(api) })
    },
    onSuccess: () => client.invalidateQueries({ queryKey: brandingKeys.smtp }),
  })
}

const domainScopeOf = (scope: BrandingScope) =>
  scope.orgId && scope.deploymentId
    ? { orgId: scope.orgId, deploymentId: scope.deploymentId }
    : null

const domainsPathOf = (scope: { orgId: string; deploymentId: string }) => ({
  organisation_id: scope.orgId,
  deployment_id: scope.deploymentId,
})

export const useCustomDomains = () => {
  const scope = useBrandingScope()
  const api = domainScopeOf(scope)
  return useQuery({
    queryKey: [...brandingKeys.domains, scope.orgId, scope.deploymentId],
    enabled: api !== null,
    queryFn: async ({ signal }): Promise<CustomDomain[]> => {
      if (!api) return []
      return parseCustomDomains(
        await createApi(signal).get(DOMAINS_PATH, { path: domainsPathOf(api) })
      )
    },
  })
}

export const useAddCustomDomain = () => {
  const client = useQueryClient()
  const api = domainScopeOf(useBrandingScope())
  return useMutation({
    mutationFn: async (name: string): Promise<CustomDomain> => {
      if (!api) throw new Error('Pick a deployment first.')
      return parseCustomDomain(
        await createApi().post(DOMAINS_PATH, { path: domainsPathOf(api), body: { name } })
      )
    },
    onSuccess: () => client.invalidateQueries({ queryKey: brandingKeys.domains }),
  })
}

export const useVerifyCustomDomain = () => {
  const client = useQueryClient()
  const api = domainScopeOf(useBrandingScope())
  return useMutation({
    mutationFn: async (domainId: string): Promise<CustomDomain> => {
      if (!api) throw new Error('Pick a deployment first.')
      return parseCustomDomain(
        await createApi().post(VERIFY_DOMAIN_PATH, {
          path: { ...domainsPathOf(api), domain_id: domainId },
        })
      )
    },
    onSuccess: () => client.invalidateQueries({ queryKey: brandingKeys.domains }),
  })
}

export const useRemoveCustomDomain = () => {
  const client = useQueryClient()
  const api = domainScopeOf(useBrandingScope())
  return useMutation({
    mutationFn: async (domainId: string) => {
      if (!api) throw new Error('Pick a deployment first.')
      await createApi().delete(DOMAIN_PATH, {
        path: { ...domainsPathOf(api), domain_id: domainId },
      })
    },
    onSuccess: () => client.invalidateQueries({ queryKey: brandingKeys.domains }),
  })
}
