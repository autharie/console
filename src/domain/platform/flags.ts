import type { Flag, FlagValue } from './types'

export const FLAGS_PER_PAGE = 12

export const effectiveValue = (flag: Flag, tenantId: string): boolean =>
  flag.overrides[tenantId]?.value ?? flag.defaultOn

export const valueFor = (flag: Flag, tenantId: string): FlagValue => {
  const override = flag.overrides[tenantId]
  return override ? (override.value ? 'on' : 'off') : 'def'
}

export const overridesOn = (flag: Flag): number =>
  Object.values(flag.overrides).filter((o) => o.value).length

export const overridesOff = (flag: Flag): number =>
  Object.values(flag.overrides).filter((o) => !o.value).length

export const tenantOverridesOn = (flags: Flag[], tenantId: string): number =>
  flags.filter((f) => f.overrides[tenantId]?.value === true).length

export const tenantOverridesOff = (flags: Flag[], tenantId: string): number =>
  flags.filter((f) => f.overrides[tenantId]?.value === false).length

export const matchesText = (query: string, ...parts: string[]): boolean =>
  !query || parts.join(' ').toLowerCase().includes(query)
