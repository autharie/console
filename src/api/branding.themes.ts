import { useParams } from '@tanstack/react-router'

import {
  DEFAULT_THEME_NAME,
  pickTheme,
  tokensWithTheme,
  type ThemeFields,
} from '@/domain/auth-pages/adapters/theme'

import { createApi } from './http'
import { useRealms } from './shared.api'

export const themeKeys = {
  login: ['branding', 'login'] as const,
  authPages: ['auth-pages'] as const,
}

export type ApiScope = { orgId: string; deploymentId: string; realm: string }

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

export const apiScopeOf = (scope: BrandingScope): ApiScope | null =>
  scope.realm ? { orgId: scope.orgId, deploymentId: scope.deploymentId, realm: scope.realm } : null

export const pathOf = (scope: ApiScope) => ({
  organisation_id: scope.orgId,
  deployment_id: scope.deploymentId,
  realm: scope.realm,
})

export const fetchThemes = (scope: ApiScope, signal?: AbortSignal) =>
  createApi(signal).get(
    '/organisations/{organisation_id}/deployments/{deployment_id}/branding/{realm}/themes',
    { path: pathOf(scope) }
  )

export async function publishThemeFields(
  scope: ApiScope,
  fields: Partial<ThemeFields>,
  createWith: Partial<ThemeFields> = fields
) {
  const api = createApi()
  const { data } = await fetchThemes(scope)
  const target = pickTheme(data)
  const path = pathOf(scope)
  const saved = target
    ? Object.keys(fields).length
      ? (
          await api.put(
            '/organisations/{organisation_id}/deployments/{deployment_id}/branding/{realm}/themes/{theme_id}',
            {
              path: { ...path, theme_id: target.id },
              body: { tokens: tokensWithTheme(target.tokens, fields) },
            }
          )
        ).data
      : target
    : (
        await api.post(
          '/organisations/{organisation_id}/deployments/{deployment_id}/branding/{realm}/themes',
          { path, body: { name: DEFAULT_THEME_NAME, tokens: tokensWithTheme({}, createWith) } }
        )
      ).data
  await api.post(
    '/organisations/{organisation_id}/deployments/{deployment_id}/branding/{realm}/themes/{theme_id}/activate',
    { path: { ...path, theme_id: saved.id } }
  )
}
