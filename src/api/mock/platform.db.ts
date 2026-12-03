import type { Deployment } from '@/domain/shared/types'
import type {
  Flag,
  FlagAssignment,
  FlagValue,
  NewFlag,
  PlacedDeployment,
} from '@/domain/platform/types'

import { respond } from './respond'

const STAFF = 'Nathael B.'
const TODAY = 'Dec 2'

const db = {
  flags: [] as Flag[],
}

const SIZING: Record<string, readonly [string, string]> = {
  Starter: ['0.5', '1 GiB'],
  Business: ['2', '4 GiB'],
  Enterprise: ['4', '8 GiB'],
}

export const listFlags = () => respond(db.flags)
export const hasMockFlag = (key: string) => db.flags.some((f) => f.key === key)

export function placedFromFleet(
  deployments: ReadonlyArray<Deployment>,
  planeName: string,
  organisationName: (orgId: string) => string
): PlacedDeployment[] {
  return deployments
    .filter((d) => d.dataPlane === planeName)
    .map((d) => {
      const [cpu, memory] = d.status === 'er' ? ['—', '—'] : (SIZING[d.plan] ?? ['—', '—'])
      return {
        id: d.id,
        name: d.name,
        organisation: organisationName(d.orgId),
        cpu,
        memory,
        status: d.status,
        label: d.label,
      }
    })
}

export function setFlagValue(key: string, tenantId: string, value: FlagValue) {
  const flag = db.flags.find((f) => f.key === key)
  if (flag) {
    if (value === 'def') delete flag.overrides[tenantId]
    else flag.overrides[tenantId] = { value: value === 'on', by: STAFF, at: TODAY }
  }
  return respond(flag ?? null)
}

export function assignFlag({ key, tenantIds, value }: FlagAssignment) {
  const flag = db.flags.find((f) => f.key === key)
  if (flag) {
    tenantIds.forEach((id) => {
      flag.overrides[id] = { value: value === 'on', by: STAFF, at: TODAY }
    })
  }
  return respond(flag ?? null)
}

export function toggleFlagDefault(key: string) {
  const flag = db.flags.find((f) => f.key === key)
  if (flag) flag.defaultOn = !flag.defaultOn
  return respond(flag ?? null)
}

export function createFlag(input: NewFlag) {
  const flag = {
    key: input.key,
    description: input.description || 'No description',
    defaultOn: input.defaultOn,
    overrides: {},
  }
  db.flags.push(flag)
  return respond(flag)
}

export function deleteFlag(key: string) {
  db.flags = db.flags.filter((f) => f.key !== key)
  return respond(key)
}
