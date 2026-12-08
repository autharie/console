import { APPLICATIONS } from '@/domain/shared/data/applications'
import { FLEET_DEPLOYMENTS } from '@/domain/shared/data/deployments'
import { EXIT_REASON_COUNTS, EXIT_REASON_LABEL } from '@/domain/shared/data/exit-reasons'
import { SUPPORT_WAITING } from '@/domain/shared/data/support'
import { USERS } from '@/domain/shared/data/users'
import type {
  Application,
  DataPlane,
  Deployment,
  ExitSurvey,
  Organisation,
  User,
} from '@/domain/shared/types'

import { cachedDeployments, cachedOrganisations, cachedRealms } from '../shared.cache'
import { respond } from './respond'

const db = {
  organisations: [] as Organisation[],
  deployments: structuredClone(FLEET_DEPLOYMENTS),
  applications: structuredClone(APPLICATIONS),
  users: structuredClone(USERS),
  dataPlanes: [] as DataPlane[],
  supportWaiting: { ...SUPPORT_WAITING },
  exitReasons: structuredClone(EXIT_REASON_COUNTS),
  exitAnswers: [] as ExitSurvey[],
}

export type Family =
  | 'organisations'
  | 'deployments'
  | 'realms'
  | 'applications'
  | 'users'
  | 'dataPlanes'
  | 'exitSurveys'
  | 'supportWaiting'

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
  organisations: () => [...cachedOrganisations(), ...db.organisations],
  deployments: allDeployments,
  deployment: (id: string) => allDeployments().find((d) => d.id === id),
  deploymentByName: (name: string) => allDeployments().find((d) => d.name === name),
  realms: () => cachedRealms(),
  user: (id: string) => db.users.find((u) => u.id === id),
}

export const listFleetDeployments = () => respond(db.deployments)
export const listApplications = () => respond(db.applications)
export const listUsers = () => respond(db.users)
export const mockDataPlanes = () => db.dataPlanes
export const listExitSurveys = () => respond({ reasons: db.exitReasons, answers: db.exitAnswers })
export const getSupportWaiting = (organisation: string) =>
  respond(db.supportWaiting[organisation] ?? 0)

export const mockOrganisations = () => db.organisations

export function addOrganisation(organisation: Organisation) {
  db.organisations.push(organisation)
  emit('organisations')
  return respond(organisation)
}

export function removeOrganisation(id: string) {
  db.organisations = db.organisations.filter((o) => o.id !== id)
  emit('organisations')
  return respond(id)
}

export function addApplication(application: Application) {
  db.applications.push(application)
  emit('applications')
  return respond(application)
}

export function addUser(user: User) {
  db.users.unshift(user)
  emit('users')
  return respond(user)
}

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

export function mapStandardStorage() {
  const plane = db.dataPlanes.find((d) => d.name === 'de-fra-1')
  if (plane) {
    plane.status = 'ok'
    plane.label = 'Ready'
  }
  db.deployments
    .filter((d) => d.failure && d.dataPlane === 'de-fra-1')
    .forEach((d) => retryDeployment(d.id))
  emit('dataPlanes', 'deployments')
  return respond(plane ?? null)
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

export type NewExitSurvey = Omit<ExitSurvey, 'id'>

export function recordExitSurvey(input: NewExitSurvey) {
  const reason = EXIT_REASON_LABEL[input.reason] ?? input.reason
  const answer: ExitSurvey = { ...input, reason, id: crypto.randomUUID() }
  db.exitAnswers.push(answer)
  const row = db.exitReasons.find((x) => x.reason === reason)
  if (row) row.count += 1
  else db.exitReasons.push({ reason, count: 1 })
  emit('exitSurveys')
  return respond(answer)
}
