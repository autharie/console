import type { User } from '@/domain/shared/types'

import type { UserSummary } from './iam-result'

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
