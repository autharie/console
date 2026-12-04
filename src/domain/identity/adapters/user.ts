import type { User } from '@/domain/shared/types'

import type { UserDetail, UserSession, UserSummary } from './iam-result'

const NOT_REPORTED = '—'

function displayName(source: UserSummary) {
  const full = `${source.firstname} ${source.lastname}`.trim()
  return full || source.username
}

function statusOf(source: UserSummary): Pick<User, 'status' | 'statusLabel'> {
  if (!source.enabled) return { status: 'er', statusLabel: 'Disabled' }
  if (!source.emailVerified) return { status: 'wa', statusLabel: 'Email not verified' }
  return { status: 'ok', statusLabel: 'Active' }
}

export const toUser = (source: UserSummary): User => ({
  id: source.id,
  name: displayName(source),
  email: source.email || NOT_REPORTED,
  ...statusOf(source),
  mfa: NOT_REPORTED,
  lastSignIn: NOT_REPORTED,
  created: source.createdAt.slice(0, 10) || NOT_REPORTED,
})

export type SessionRow = { id: string; device: string; address: string; lastSeen: string }

const stamp = (iso: string) => (iso ? iso.slice(0, 16).replace('T', ' ') : NOT_REPORTED)

const toSession = (source: UserSession): SessionRow => ({
  id: source.id,
  device: source.userAgent || 'Unknown device',
  address: source.ipAddress || NOT_REPORTED,
  lastSeen: stamp(source.lastSeenAt || source.createdAt),
})

export type UserView = { user: User; sessions: SessionRow[]; requiredActions: string[] }

export function toUserView(source: UserDetail): UserView {
  const sessions = source.sessions.map(toSession)
  return {
    user: { ...toUser(source), lastSignIn: sessions[0]?.lastSeen ?? NOT_REPORTED },
    sessions,
    requiredActions: source.requiredActions,
  }
}
