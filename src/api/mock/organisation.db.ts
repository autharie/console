import { API_TOKENS, TOKEN_EXPIRY_LABELS } from '@/domain/organisation/data/org-fixtures'
import type { ApiToken, OrgProfile, TokenExpiry } from '@/domain/organisation/types'

import { respond } from './respond'

type OrgState = {
  tokens: ApiToken[]
}

const states = new Map<string, OrgState>()
const profiles: OrgProfile[] = []

const stateOf = (orgId: string): OrgState => {
  const existing = states.get(orgId)
  if (existing) return existing
  const created: OrgState = {
    tokens: structuredClone(API_TOKENS),
  }
  states.set(orgId, created)
  return created
}

const listeners = new Set<() => void>()

export function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

const emit = () => listeners.forEach((l) => l())

export const listTokens = (orgId: string) => respond([...stateOf(orgId).tokens])

export const peekToken = (orgId: string, id: string) =>
  stateOf(orgId).tokens.find((t) => t.id === id)

export function addToken(input: {
  orgId: string
  name: string
  role: string
  expiry: TokenExpiry
}) {
  const date = TOKEN_EXPIRY_LABELS.find((e) => e.value === input.expiry)?.date ?? 'Never'
  const token: ApiToken = {
    id: crypto.randomUUID(),
    name: input.name,
    role: input.role,
    lastUsed: 'Never',
    expires: date,
  }
  const state = stateOf(input.orgId)
  state.tokens = [token, ...state.tokens]
  emit()
  return respond({ token, secret: `aut_${crypto.randomUUID().replace(/-/g, '')}` })
}

export function revokeToken(orgId: string, id: string) {
  const state = stateOf(orgId)
  state.tokens = state.tokens.filter((t) => t.id !== id)
  emit()
  return respond(id)
}

export function addProfile(profile: OrgProfile) {
  profiles.push(profile)
  return respond(profile)
}
