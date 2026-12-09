import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import {
  parseCustomDomain,
  parseCustomDomains,
  type CustomDomain,
} from '@/domain/branding/adapters/custom-domain'
import { loginFromTokens } from '@/domain/branding/adapters/login'
import { DEFAULT_LOGIN_THEME } from '@/domain/branding/data/login'
import { pickTheme } from '@/domain/auth-pages/adapters/theme'
import { smtpBodyFromValues } from '@/domain/branding/adapters/smtp'
import type { EmailValues } from '@/domain/branding/pages/ui/email-page'
import type { LoginTheme } from '@/domain/branding/types'

import { createApi } from './http'
import * as authDb from './mock/auth-pages.db'
import {
  apiScopeOf,
  fetchThemes,
  pathOf,
  publishThemeFields,
  themeKeys,
  useBrandingScope,
  type BrandingScope,
} from './branding.themes'

export const brandingKeys = {
  login: themeKeys.login,
  smtp: ['branding', 'smtp'] as const,
  domains: ['branding', 'domains'] as const,
}

const SMTP_PATH =
  '/organisations/{organisation_id}/deployments/{deployment_id}/branding/{realm}/smtp'
const DOMAINS_PATH = '/organisations/{organisation_id}/deployments/{deployment_id}/domains'
const DOMAIN_PATH = `${DOMAINS_PATH}/{domain_id}`
const SMTP_POLL_MS = 3000
const PORT_MAX = 65535
const VERIFY_DOMAIN_PATH =
  '/organisations/{organisation_id}/deployments/{deployment_id}/domains/{domain_id}/verify'

export const useLoginTheme = () => {
  const scope = useBrandingScope()
  const api = apiScopeOf(scope)
  return useQuery({
    queryKey: [...brandingKeys.login, scope.key, scope.realm],
    enabled: !scope.loading,
    queryFn: async ({ signal }): Promise<LoginTheme> => {
      if (!api) return DEFAULT_LOGIN_THEME
      const { data } = await fetchThemes(api, signal)
      const target = pickTheme(data)
      return target ? loginFromTokens(target.tokens, DEFAULT_LOGIN_THEME) : DEFAULT_LOGIN_THEME
    },
  })
}

export const useSaveLogin = () => {
  const client = useQueryClient()
  const scope = useBrandingScope()
  const api = apiScopeOf(scope)
  return useMutation({
    mutationFn: async (theme: LoginTheme) => {
      if (api) {
        const fields = { c: theme.color, bg: theme.background }
        await publishThemeFields(api, fields)
        authDb.clearDraft(scope.key, ['c', 'bg'])
      }
    },
    onSuccess: () =>
      Promise.all([
        client.invalidateQueries({ queryKey: brandingKeys.login }),
        client.invalidateQueries({ queryKey: themeKeys.authPages }),
      ]),
  })
}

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
