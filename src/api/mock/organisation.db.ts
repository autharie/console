import { AUDIT_EVENTS } from '@/domain/organisation/data/audit'
import { PROVIDERS } from '@/domain/organisation/data/providers'
import {
  API_TOKENS,
  BILLING,
  CREDENTIALS,
  INVITATIONS,
  TOKEN_EXPIRY_LABELS,
} from '@/domain/organisation/data/org-fixtures'
import type {
  ApiToken,
  Credential,
  CustomRole,
  Invitation,
  OrgProfile,
  ProviderKey,
  TokenExpiry,
} from '@/domain/organisation/types'

import { respond } from './respond'

const db = {
  invitations: structuredClone(INVITATIONS),
  tokens: structuredClone(API_TOKENS),
  credentials: structuredClone(CREDENTIALS),
  customRoles: [] as CustomRole[],
  billing: { ...BILLING },
  transfer: null as string | null,
  removedMembers: [] as string[],
  profiles: [] as OrgProfile[],
}

const listeners = new Set<() => void>()

export function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

const emit = () => listeners.forEach((l) => l())

export const listAudit = () => respond(AUDIT_EVENTS)
export const listInvitations = () => respond(db.invitations)
export const listTokens = () => respond(db.tokens)
export const listCredentials = () => respond(db.credentials)
export const listCustomRoles = () => respond(db.customRoles)
export const getBilling = () => respond(db.billing)
export const getTransfer = () => respond(db.transfer)
export const listRemovedMembers = () => respond(db.removedMembers)

export const peekInvitation = (id: string) => db.invitations.find((i) => i.id === id)
export const peekToken = (id: string) => db.tokens.find((t) => t.id === id)
export const peekCredential = (id: string) => db.credentials.find((c) => c.id === id)
export const peekCustomRole = (id: string) => db.customRoles.find((r) => r.id === id)

export function addInvitations(input: { emails: string[]; role: string }) {
  const created: Invitation[] = input.emails.map((email) => ({
    id: crypto.randomUUID(),
    email,
    role: input.role,
    sent: 'Dec 2',
    expires: 'Dec 9',
  }))
  db.invitations.push(...created)
  emit()
  return respond(created)
}

export function revokeInvitation(id: string) {
  db.invitations = db.invitations.filter((i) => i.id !== id)
  emit()
  return respond(id)
}

export function removeMember(email: string) {
  if (!db.removedMembers.includes(email)) db.removedMembers.push(email)
  emit()
  return respond(email)
}

export function addToken(input: { name: string; role: string; expiry: TokenExpiry }) {
  const date = TOKEN_EXPIRY_LABELS.find((e) => e.value === input.expiry)?.date ?? 'Never'
  const token: ApiToken = {
    id: crypto.randomUUID(),
    name: input.name,
    role: input.role,
    lastUsed: 'Never',
    expires: date,
  }
  db.tokens.unshift(token)
  emit()
  return respond({ token, secret: `aut_${crypto.randomUUID().replace(/-/g, '')}` })
}

export function revokeToken(id: string) {
  db.tokens = db.tokens.filter((t) => t.id !== id)
  emit()
  return respond(id)
}

export function connectProvider(input: { provider: ProviderKey; region: string }) {
  const credential: Credential = {
    id: crypto.randomUUID(),
    name: `acme-${input.provider.toLowerCase()}`,
    provider: input.provider,
    region: input.region,
    lastChecked: 'Just now',
  }
  db.credentials.push(credential)
  emit()
  return respond(credential)
}

export function rotateCredential(id: string) {
  const credential = peekCredential(id)
  if (credential) credential.lastChecked = 'Just now'
  emit()
  return respond(id)
}

export function removeCredential(id: string) {
  db.credentials = db.credentials.filter((c) => c.id !== id)
  emit()
  return respond(id)
}

export function addCustomRole(input: Omit<CustomRole, 'id'>) {
  const role: CustomRole = { ...input, id: crypto.randomUUID() }
  db.customRoles.push(role)
  emit()
  return respond(role)
}

export function deleteCustomRole(id: string) {
  db.customRoles = db.customRoles.filter((r) => r.id !== id)
  emit()
  return respond(id)
}

export function duplicateCustomRole(id: string) {
  const role = peekCustomRole(id)
  if (role) {
    db.customRoles.push({
      ...role,
      id: crypto.randomUUID(),
      name: `${role.name} (copy)`,
      permissions: [...role.permissions],
    })
  }
  emit()
  return respond(id)
}

export function switchToStarter() {
  db.billing.plan = 'Starter'
  emit()
  return respond(db.billing)
}

export function updateCard(input: { card: string; cardExpiry: string }) {
  db.billing.card = input.card
  db.billing.cardExpiry = input.cardExpiry
  emit()
  return respond(db.billing)
}

export function setTransfer(name: string | null) {
  db.transfer = name
  emit()
  return respond(name)
}

export function addProfile(profile: OrgProfile) {
  db.profiles.push(profile)
  return respond(profile)
}

export const providerName = (key: ProviderKey) => PROVIDERS.find((p) => p.key === key)?.name ?? key
