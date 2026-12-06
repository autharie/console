import type { Schemas } from '@/api/api.client'
import type { UserSummary } from '@/domain/identity/adapters/iam-result'
import { NOT_OPENED } from '@/lib/sealing'

export const ADMIN_REALM = 'master'

export type AdminAccount = { username: string; password: string }

export function parseAdminAccount(value: unknown): AdminAccount {
  if (typeof value !== 'object' || value === null) throw new Error(NOT_OPENED)
  const { username, password } = value as Record<string, unknown>
  if (typeof username !== 'string' || typeof password !== 'string') throw new Error(NOT_OPENED)
  return { username, password }
}

const same = (left: string, right: string) => left.toLowerCase() === right.toLowerCase()

export const holdsAccount = (users: UserSummary[], email: string) =>
  email !== '' && users.some((user) => same(user.username, email) || same(user.email, email))

const SERVING: ReadonlyArray<Schemas.DeploymentStatus> = ['successful', 'upgrade_required']

export const isServing = (status: Schemas.DeploymentStatus | undefined) =>
  status !== undefined && SERVING.includes(status)

export const adminConsoleUrl = (host: string) => (host ? `https://${host}` : '')

const CREATED_KEY = 'autharie-created-deployments'

function readCreated(storage: Storage): string[] {
  const value: unknown = JSON.parse(storage.getItem(CREATED_KEY) ?? '[]')
  return Array.isArray(value) ? value.filter((id) => typeof id === 'string') : []
}

export function rememberCreated(deploymentId: string, storage: Storage = sessionStorage) {
  try {
    storage.setItem(CREATED_KEY, JSON.stringify([...readCreated(storage), deploymentId]))
  } catch {
    return
  }
}

export function wasJustCreated(deploymentId: string, storage: Storage = sessionStorage) {
  try {
    return readCreated(storage).includes(deploymentId)
  } catch {
    return false
  }
}

export function forgetCreated(deploymentId: string, storage: Storage = sessionStorage) {
  try {
    const rest = readCreated(storage).filter((id) => id !== deploymentId)
    storage.setItem(CREATED_KEY, JSON.stringify(rest))
  } catch {
    return
  }
}
