import { buildFlags } from '@/domain/platform/data/flags'
import { TRAIL } from '@/domain/platform/data/trail'
import { UPGRADE_REQUESTS } from '@/domain/platform/data/upgrades'
import type { DataPlane, Release } from '@/domain/shared/types'
import type {
  FlagAssignment,
  FlagValue,
  NewDataPlane,
  NewFlag,
  NewRelease,
} from '@/domain/platform/types'

import { respond } from './respond'

const STAFF = 'Nathael B.'
const TODAY = 'Dec 2'

const db = {
  upgrades: structuredClone(UPGRADE_REQUESTS),
  flags: buildFlags(),
  trail: structuredClone(TRAIL),
  offers: {} as Record<string, boolean[]>,
}

const DEFAULT_OFFERS = [true, true, true, false]

export const listUpgrades = () => respond(db.upgrades)
export const listFlags = () => respond(db.flags)
export const listTrail = () => respond(db.trail)
export const getOffers = (tenantId: string) => respond(db.offers[tenantId] ?? DEFAULT_OFFERS)

export function setOffer(tenantId: string, index: number, on: boolean) {
  const next = [...(db.offers[tenantId] ?? DEFAULT_OFFERS)]
  next[index] = on
  db.offers[tenantId] = next
  return respond(next)
}

export function buildDataPlane(input: NewDataPlane): DataPlane {
  return {
    id: crypto.randomUUID(),
    name: input.name,
    provider: input.provider,
    region: input.region,
    status: 'in',
    label: 'Waiting for first report',
    cpu: [0, 0],
    memory: [0, 0],
    storage: [0, 0],
    deployments: 0,
    owner: input.owner || 'Autharie',
    lastSeen: 'never',
    version: '—',
  }
}

export function requestUpgrade(dataPlanes: string[], version: string) {
  const created = [...dataPlanes].reverse().map((dataPlane) => ({
    id: crypto.randomUUID(),
    dataPlane,
    version,
    status: 'in' as const,
    label: 'Queued',
    requested: 'Just now',
  }))
  db.upgrades.unshift(...created)
  return respond(created)
}

export function buildRelease(input: NewRelease): Release {
  return {
    version: input.version,
    risk: input.risk,
    upgradesFrom: input.upgradesFrom || '—',
    minOperator: input.minOperator || '1.4.0',
    published: 'Today',
    deployments: 0,
    notes: input.notes,
  }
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
