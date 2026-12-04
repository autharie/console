import type { Schemas } from '@/api/api.client'
import type { StatusTone } from '@/components/mockup'

import { agoText } from './audit'

export type ActionStatusView = { tone: StatusTone; label: string }

export type ActionRow = {
  id: string
  kind: string
  status: ActionStatusView
  createdAt: string
}

export type ActionStep = { label: string; at: string }

export type ActionDetail = {
  row: ActionRow
  steps: ActionStep[]
  failure: string | null
}

export function statusOf(status: Schemas.ActionStatus): ActionStatusView {
  if (status === 'Pending') return { tone: 'neutral', label: 'Pending' }
  if ('Leased' in status) return { tone: 'in', label: 'Leased' }
  if ('Pulled' in status) return { tone: 'in', label: 'Picked up' }
  if ('Published' in status) return { tone: 'ok', label: 'Sent to data plane' }
  return { tone: 'er', label: 'Failed' }
}

export function failureText(reason: Schemas.ActionFailureReason): string {
  if (reason === 'InvalidPayload') return 'The request was invalid'
  if (reason === 'UnsupportedAction') return 'The data plane does not support this action'
  if (reason === 'PublishFailed') return 'The result could not be published'
  if (reason === 'Timeout') return 'The data plane did not answer in time'
  return reason.InternalError
}

function kindOf(type: string): string {
  const text = type.replace(/[._-]+/g, ' ').trim()
  return text ? text.charAt(0).toUpperCase() + text.slice(1) : 'Action'
}

const stamp = (iso: string): string =>
  `${new Date(iso).toISOString().slice(0, 16).replace('T', ' ')} UTC`

export function actionRowOf(action: Schemas.Action, now: number): ActionRow {
  return {
    id: action.id,
    kind: kindOf(action.action_type),
    status: statusOf(action.status),
    createdAt: agoText(action.metadata.created_at, now),
  }
}

function reachedOf(status: Schemas.ActionStatus): ActionStep | null {
  if (status === 'Pending') return null
  if ('Leased' in status) return { label: 'Leased until', at: stamp(status.Leased.until) }
  if ('Pulled' in status) return { label: 'Picked up', at: stamp(status.Pulled.at) }
  if ('Published' in status) return { label: 'Published', at: stamp(status.Published.at) }
  return { label: 'Failed', at: stamp(status.Failed.at) }
}

export function actionDetailOf(action: Schemas.Action, now: number): ActionDetail {
  const reached = reachedOf(action.status)
  const created = { label: 'Created', at: stamp(action.metadata.created_at) }
  const status = action.status
  return {
    row: actionRowOf(action, now),
    steps: reached ? [created, reached] : [created],
    failure:
      typeof status === 'object' && 'Failed' in status ? failureText(status.Failed.reason) : null,
  }
}
