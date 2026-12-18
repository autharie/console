import type { Schemas } from '@/api/api.client'
import { cadenceLabel, firstDayOf, type CadenceValue } from '@/domain/shared/adapters/cadence'

export type PendingCadence = { cadence: CadenceValue; from: string }

export type CadenceView = { current: CadenceValue; next: PendingCadence | null }

export const toCadenceView = (dto: Schemas.BillingCadenceResponse): CadenceView => ({
  current: dto.current,
  next: dto.next ? { cadence: dto.next.cadence, from: dto.next.from } : null,
})

export const pendingText = (next: PendingCadence) =>
  `Switches to ${cadenceLabel(next.cadence).toLowerCase()} on ${firstDayOf(next.from)}`

export const canSaveCadence = (view: CadenceView, picked: CadenceValue) =>
  view.next ? picked !== view.next.cadence : picked !== view.current
