import type { Schemas } from '@/api/api.client'

import type { Cidr } from '../types'

export const rangesOf = (access: Schemas.NetworkAccess): string[] =>
  access.kind === 'restricted' ? [...access.allowed] : []

export const isOpen = (access: Schemas.NetworkAccess): boolean => rangesOf(access).length === 0

export function cidrsOf(
  access: Schemas.NetworkAccess,
  labels: Readonly<Record<string, string>>
): Cidr[] {
  return rangesOf(access).map((range) => ({ id: range, range, label: labels[range] ?? '—' }))
}

export function addRange(current: ReadonlyArray<string>, range: string): string[] {
  return current.includes(range) ? [...current] : [...current, range]
}

export const removeRange = (current: ReadonlyArray<string>, range: string): string[] =>
  current.filter((r) => r !== range)

const V4 = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})\/(\d{1,2})$/

export function isCidrV4(value: string): boolean {
  const match = V4.exec(value)
  if (!match) return false
  const octets = match.slice(1, 5).map(Number)
  return octets.every((o) => o <= 255) && Number(match[5]) <= 32
}

export const removesLastRange = (current: ReadonlyArray<string>, range: string): boolean =>
  current.length === 1 && current[0] === range
