import { DEFAULT_GENERAL, INITIAL_GRANTS } from '@/domain/deployment/data/settings'
import type { Grant } from '@/domain/deployment/types'

import { respond } from './respond'

export type MockSlice = {
  description: string
  extcopy: boolean
  window: string | null
  grants: Grant[]
  labels: Record<string, string>
}

const slices = new Map<string, MockSlice>()
const listeners = new Set<() => void>()

export const subscribeDeploymentDb = (listener: () => void) => {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

const touch = () => listeners.forEach((l) => l())

function sliceOf(deploymentId: string): MockSlice {
  const hit = slices.get(deploymentId)
  if (hit) return hit
  const created: MockSlice = {
    description: DEFAULT_GENERAL.description,
    extcopy: false,
    window: null,
    grants: structuredClone(INITIAL_GRANTS),
    labels: {},
  }
  slices.set(deploymentId, created)
  return created
}

export const getMockSlice = (deploymentId: string) => respond(sliceOf(deploymentId))

export function saveDescription(deploymentId: string, description: string) {
  sliceOf(deploymentId).description = description
  touch()
  return respond(description)
}

export function saveWindow(deploymentId: string, window: string) {
  sliceOf(deploymentId).window = window
  touch()
  return respond(window)
}

export function setExtcopy(deploymentId: string, on: boolean) {
  sliceOf(deploymentId).extcopy = on
  touch()
  return respond(on)
}

export function setLabel(deploymentId: string, range: string, label: string) {
  const slice = sliceOf(deploymentId)
  slice.labels = { ...slice.labels, [range]: label }
  touch()
  return respond(label)
}

export function addIssuedGrant(deploymentId: string, grant: Grant) {
  sliceOf(deploymentId).grants.unshift(grant)
  touch()
  return respond(grant)
}

export function revokeGrant(deploymentId: string, grantId: string) {
  const grant = sliceOf(deploymentId).grants.find((g) => g.id === grantId)
  if (grant) grant.state = 'revoked'
  touch()
  return respond(grantId)
}
