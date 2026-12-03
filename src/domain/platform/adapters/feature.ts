import type { Schemas } from '@/api/api.client'
import type { Flag, FlagOverride } from '../types'

const UNKNOWN = '—'

export type TenantFeatures = {
  tenantId: string
  views: ReadonlyArray<Schemas.TenantFeatureView>
}

const overrideOf = (value: boolean): FlagOverride => ({ value, by: UNKNOWN, at: UNKNOWN })

export function toFlags(
  features: ReadonlyArray<Schemas.FeatureView>,
  perTenant: ReadonlyArray<TenantFeatures>
): Flag[] {
  return features.map((feature) => {
    const overrides: Record<string, FlagOverride> = {}
    perTenant.forEach(({ tenantId, views }) => {
      const view = views.find((v) => v.key === feature.key)
      if (view && typeof view.override === 'boolean')
        overrides[tenantId] = overrideOf(view.override)
    })
    return {
      key: feature.key,
      description: feature.description,
      defaultOn: feature.enabled_by_default,
      overrides,
    }
  })
}

export function applyOverride(
  flags: ReadonlyArray<Flag>,
  key: string,
  tenantId: string,
  override: boolean | null | undefined
): Flag[] {
  return flags.map((flag) => {
    if (flag.key !== key) return flag
    const overrides = { ...flag.overrides }
    if (typeof override === 'boolean') overrides[tenantId] = overrideOf(override)
    else delete overrides[tenantId]
    return { ...flag, overrides }
  })
}

export const applyDefault = (flags: ReadonlyArray<Flag>, key: string, enabled: boolean): Flag[] =>
  flags.map((flag) => (flag.key === key ? { ...flag, defaultOn: enabled } : flag))

export const overrideBody = (value: 'on' | 'off' | 'def'): { enabled: boolean | null } => ({
  enabled: value === 'def' ? null : value === 'on',
})

export const setByLabel = (override: FlagOverride): string =>
  override.by === UNKNOWN && override.at === UNKNOWN ? UNKNOWN : `${override.by} · ${override.at}`
