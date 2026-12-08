import { FLEET_DEPLOYMENTS } from '@/domain/shared/data/deployments'
import { SUPPORT_WAITING } from '@/domain/shared/data/support'
import type { DataPlane, Deployment } from '@/domain/shared/types'

import { cachedDeployments, cachedRealms } from '../shared.cache'
import { respond } from './respond'

const db = {
  deployments: structuredClone(FLEET_DEPLOYMENTS),
  dataPlanes: [] as DataPlane[],
  supportWaiting: { ...SUPPORT_WAITING },
}

export type Family = 'deployments' | 'realms' | 'dataPlanes' | 'supportWaiting'

const listeners = new Set<(family: Family) => void>()

export function subscribe(listener: (family: Family) => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

const emit = (...families: Family[]) =>
  families.forEach((family) => listeners.forEach((l) => l(family)))

const allDeployments = () => [...cachedDeployments(), ...db.deployments]

export const peek = {
  deployments: allDeployments,
  deployment: (id: string) => allDeployments().find((d) => d.id === id),
  deploymentByName: (name: string) => allDeployments().find((d) => d.name === name),
  realms: () => cachedRealms(),
}

export const listFleetDeployments = () => respond(db.deployments)
export const mockDataPlanes = () => db.dataPlanes
export const getSupportWaiting = (organisation: string) =>
  respond(db.supportWaiting[organisation] ?? 0)

export function setSupportWaiting(organisation: string, count: number) {
  db.supportWaiting[organisation] = count
  emit('supportWaiting')
  return respond(count)
}

export function updateDeployment(id: string, patch: Partial<Deployment>) {
  const deployment = db.deployments.find((d) => d.id === id)
  if (deployment) {
    const record: Record<string, unknown> = deployment
    Object.entries(patch).forEach(([key, value]) => {
      if (value === undefined) delete record[key]
      else record[key] = value
    })
  }
  emit('deployments')
  return respond(deployment ?? null)
}

const RETRY_PATCH: Partial<Deployment> = {
  status: 'in',
  label: 'Provisioning',
  failure: undefined,
  version: '0.9.2',
  updated: 'Just now',
  updatedBy: 'Nathael B.',
  lastArchive: '—',
}

export const retryDeployment = (id: string) => updateDeployment(id, RETRY_PATCH)

export function firstFailedDeploymentId() {
  return db.deployments.find((d) => d.failure)?.id ?? null
}

export function updateDataPlane(id: string, patch: Partial<DataPlane>) {
  const plane = db.dataPlanes.find((d) => d.id === id)
  if (plane) Object.assign(plane, patch)
  emit('dataPlanes')
  return respond(plane ?? null)
}

export const setDataPlaneDraining = (id: string, draining: boolean) =>
  updateDataPlane(id, {
    status: draining ? 'wa' : 'ok',
    label: draining ? 'Draining' : 'Ready',
  })
