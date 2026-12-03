import { INITIAL_DOMAINS, VERIFIED_UNTIL } from '@/domain/branding/data/domains'
import { INITIAL_LOGIN } from '@/domain/branding/data/login'
import type { CustomDomain, LoginSettings } from '@/domain/branding/types'

import { respond } from './respond'

let login: LoginSettings = structuredClone(INITIAL_LOGIN)
let domains: CustomDomain[] = structuredClone(INITIAL_DOMAINS)

export const getLogin = () => respond(login)

export function saveLogin(next: LoginSettings) {
  login = structuredClone(next)
  return respond(login)
}

export const listDomains = () => respond(domains)

export function addDomain(name: string) {
  const domain: CustomDomain = {
    id: crypto.randomUUID(),
    name: name.trim().toLowerCase(),
    status: 'wa',
    statusLabel: 'Waiting for DNS',
    certificate: null,
  }
  domains = [...domains, domain]
  return respond(domain)
}

export function verifyDomain(id: string) {
  domains = domains.map((d) =>
    d.id === id ? { ...d, status: 'ok', statusLabel: 'Verified', certificate: VERIFIED_UNTIL } : d
  )
  return respond(domains.find((d) => d.id === id) ?? null)
}

export function removeDomain(id: string) {
  const removed = domains.find((d) => d.id === id) ?? null
  domains = domains.filter((d) => d.id !== id)
  return respond(removed)
}
