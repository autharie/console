import { createLogEngine } from '@/domain/deployment/data/observability'
import {
  DEFAULT_GENERAL,
  DEFAULT_SCHEDULE,
  INITIAL_CIDRS,
  INITIAL_GRANTS,
  INITIAL_SNAPSHOTS,
} from '@/domain/deployment/data/settings'
import { windowLines, type LogFilters } from '@/domain/deployment/logic/logs'
import type {
  BackupSchedule,
  Cidr,
  DeploymentState,
  DeploymentToggles,
  GeneralSettings,
  Grant,
  LogRange,
  Snapshot,
} from '@/domain/deployment/types'

import { respond } from './respond'

const engine = createLogEngine()
let fresh = engine.lastId()

const states = new Map<string, DeploymentState>()

const listeners = new Set<() => void>()
let version = 0

export const subscribeDeploymentDb = (listener: () => void) => {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export const deploymentDbVersion = () => version

function touch() {
  version++
  listeners.forEach((l) => l())
}

function stateOf(deploymentId: string): DeploymentState {
  const hit = states.get(deploymentId)
  if (hit) return hit
  const created: DeploymentState = {
    saved: { ...DEFAULT_GENERAL },
    toggles: { auto: true, minor: true, extcopy: false },
    schedule: { ...DEFAULT_SCHEDULE },
    snapshots: structuredClone(INITIAL_SNAPSHOTS),
    restored: null,
    cidrs: structuredClone(INITIAL_CIDRS),
    grants: structuredClone(INITIAL_GRANTS),
    offer: 'Business',
  }
  states.set(deploymentId, created)
  return created
}

export const readDeploymentState = stateOf

export const getDeploymentState = (deploymentId: string) => respond(stateOf(deploymentId))

export function saveGeneral(deploymentId: string, settings: GeneralSettings) {
  stateOf(deploymentId).saved = { ...settings }
  touch()
  return respond(settings)
}

export function setToggle(deploymentId: string, key: keyof DeploymentToggles, on: boolean) {
  stateOf(deploymentId).toggles[key] = on
  touch()
  return respond(on)
}

export function saveSchedule(deploymentId: string, schedule: BackupSchedule) {
  stateOf(deploymentId).schedule = { ...schedule }
  touch()
  return respond(schedule)
}

export function takeSnapshot(deploymentId: string) {
  const snapshot: Snapshot = {
    id: crypto.randomUUID(),
    name: 'Dec 2, 09:56',
    size: '—',
    kind: 'Manual',
    status: 'in',
    statusLabel: 'In progress',
  }
  stateOf(deploymentId).snapshots.unshift(snapshot)
  touch()
  return respond(snapshot)
}

export function verifySnapshot(deploymentId: string, snapshotId: string) {
  const snapshot = stateOf(deploymentId).snapshots.find((s) => s.id === snapshotId)
  if (snapshot) {
    snapshot.size = '413 MB'
    snapshot.status = 'ok'
    snapshot.statusLabel = 'Verified'
  }
  touch()
  return respond(snapshot ?? null)
}

export function setRestored(deploymentId: string, name: string | null) {
  stateOf(deploymentId).restored = name
  touch()
  return respond(name)
}

export function addCidr(deploymentId: string, range: string, label: string) {
  const cidr: Cidr = { id: crypto.randomUUID(), range, label }
  stateOf(deploymentId).cidrs.push(cidr)
  touch()
  return respond(cidr)
}

export function removeCidr(deploymentId: string, cidrId: string) {
  const state = stateOf(deploymentId)
  state.cidrs = state.cidrs.filter((c) => c.id !== cidrId)
  touch()
  return respond(cidrId)
}

export function issueGrant(deploymentId: string, duration: string) {
  const expires =
    'in ' + duration.replace(' minutes', ' min').replace(' hours', ' h').replace(' hour', ' h')
  const grant: Grant = {
    id: crypto.randomUUID(),
    name: 'Nathael Bonnal',
    issued: 'Today 09:56',
    expires,
    state: 'active',
  }
  stateOf(deploymentId).grants.unshift(grant)
  touch()
  return respond(grant)
}

export function revokeGrant(deploymentId: string, grantId: string) {
  const grant = stateOf(deploymentId).grants.find((g) => g.id === grantId)
  if (grant) grant.state = 'revoked'
  touch()
  return respond(grantId)
}

export type LogQuery = LogFilters & {
  range: LogRange
  bucket: number | null
  limit: number
}

export type LogExportQuery = Omit<LogQuery, 'limit'>

export function queryLogs(query: LogQuery) {
  const { from, list, buckets, bucketOf } = windowLines(
    engine.lines,
    engine.end(),
    query.range,
    query
  )
  const rows = query.bucket === null ? list : list.filter((l) => bucketOf(l) === query.bucket)
  const totalInRange = windowLines(engine.lines, engine.end(), query.range, {
    q: '',
    level: 'all',
    source: 'all',
  }).list.length
  const result = {
    from,
    end: engine.end(),
    buckets,
    matched: rows.length,
    totalInRange,
    lines: rows.slice(0, query.limit),
    fresh,
  }
  fresh = engine.lastId()
  return respond(result)
}

export function locateLine(range: LogRange, lineId: number, step: number) {
  const base = windowLines(engine.lines, engine.end(), range, {
    q: '',
    level: 'all',
    source: 'all',
  })
  const line = base.list.find((l) => l.id === lineId)
  if (!line) return respond(null)
  const bucket = base.bucketOf(line)
  const rows = base.list.filter((l) => base.bucketOf(l) === bucket)
  const index = rows.indexOf(line)
  return respond({ bucket, limit: Math.max(step, index + 10) })
}

export function tickLogs() {
  engine.tick()
  return respond(engine.end())
}

export const listTraces = () => respond({ traces: engine.traces, end: engine.end() })

export function exportLogs(query: LogExportQuery) {
  const { list, bucketOf } = windowLines(engine.lines, engine.end(), query.range, query)
  const rows = query.bucket === null ? list : list.filter((l) => bucketOf(l) === query.bucket)
  return respond(rows)
}
