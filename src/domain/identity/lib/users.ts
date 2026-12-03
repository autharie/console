import type { User } from '@/domain/shared/types'

import { BASE_USER_COUNT, SEED_USER_COUNT } from '../data/constants'
import type { UserFilter } from '../types'

export const USER_FILTERS: ReadonlyArray<{ value: UserFilter; label: string }> = [
  { value: 'all', label: 'All' },
  { value: 'nomfa', label: 'No MFA' },
  { value: 'locked', label: 'Locked' },
  { value: 'unv', label: 'Unverified' },
]

const matchesFilter = (user: User, filter: UserFilter) =>
  filter === 'all' ||
  (filter === 'nomfa' && user.mfa === '—') ||
  (filter === 'locked' && user.status === 'er') ||
  (filter === 'unv' && user.status === 'wa')

export function filterUsers(users: readonly User[], filter: UserFilter, query: string): User[] {
  const q = query.toLowerCase()
  return users.filter(
    (u) => matchesFilter(u, filter) && (!q || `${u.name} ${u.email}`.toLowerCase().includes(q))
  )
}

export const realmUserCount = (users: readonly User[]) =>
  BASE_USER_COUNT + users.length - SEED_USER_COUNT

export const userDisplayId = (user: User) => `usr_${user.email.length}f3a9c`
