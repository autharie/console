import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { loginFromTokens } from '@/domain/branding/adapters/login'
import { INITIAL_LOGIN } from '@/domain/branding/data/login'
import { pickTheme } from '@/domain/auth-pages/adapters/theme'
import { smtpBodyFromValues } from '@/domain/branding/adapters/smtp'
import type { EmailValues } from '@/domain/branding/pages/ui/email-page'
import type { LoginSettings } from '@/domain/branding/types'

import { createApi } from './http'
import * as authDb from './mock/auth-pages.db'
import * as db from './mock/branding.db'
import {
  apiScopeOf,
  fetchThemes,
  pathOf,
  publishThemeFields,
  themeKeys,
  useBrandingScope,
} from './branding.themes'

export const brandingKeys = {
  login: themeKeys.login,
  domains: ['branding', 'domains'] as const,
  smtp: ['branding', 'smtp'] as const,
}

const SMTP_PATH =
  '/organisations/{organisation_id}/deployments/{deployment_id}/branding/{realm}/smtp'
const SMTP_POLL_MS = 3000
const PORT_MAX = 65535

export const useLoginSettings = () => {
  const scope = useBrandingScope()
  const api = apiScopeOf(scope)
  return useQuery({
    queryKey: [...brandingKeys.login, scope.key, scope.realm],
    enabled: !scope.loading,
    queryFn: async ({ signal }): Promise<LoginSettings> => {
      const mock = await db.getLogin()
      if (!api) return mock
      const { data } = await fetchThemes(api, signal)
      const target = pickTheme(data)
      if (target) return loginFromTokens(target.tokens, mock)
      const { color, background } = INITIAL_LOGIN.theme
      return { ...mock, theme: { ...mock.theme, color, background } }
    },
  })
}

export const useDomains = () =>
  useQuery({ queryKey: brandingKeys.domains, queryFn: db.listDomains })

export const useSaveLogin = () => {
  const client = useQueryClient()
  const scope = useBrandingScope()
  const api = apiScopeOf(scope)
  return useMutation({
    mutationFn: async (settings: LoginSettings) => {
      if (api) {
        const fields = { c: settings.theme.color, bg: settings.theme.background }
        await publishThemeFields(api, fields)
        authDb.clearDraft(scope.key, ['c', 'bg'])
      }
      return db.saveLogin(settings)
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

export const useAddDomain = () => {
  const client = useQueryClient()
  return useMutation({
    mutationFn: db.addDomain,
    onSuccess: () => client.invalidateQueries({ queryKey: brandingKeys.domains }),
  })
}

export const useVerifyDomain = () => {
  const client = useQueryClient()
  return useMutation({
    mutationFn: db.verifyDomain,
    onSuccess: () => client.invalidateQueries({ queryKey: brandingKeys.domains }),
  })
}

export const useRemoveDomain = () => {
  const client = useQueryClient()
  return useMutation({
    mutationFn: db.removeDomain,
    onSuccess: () => client.invalidateQueries({ queryKey: brandingKeys.domains }),
  })
}
