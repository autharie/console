import type { Schemas } from '@/api/api.client'
import type { Signal } from '../types'
import { formatStamp } from './format'

const ERROR_KINDS: ReadonlyArray<Schemas.SignalKind> = [
  'dataplane.heartbeat_stale',
  'deployment.unreachable',
  'backup.failed',
]

const KIND_LABELS: Record<Schemas.SignalKind, string> = {
  'dataplane.heartbeat_stale': 'Data plane silent',
  'deployment.unreachable': 'Deployment unreachable',
  'backup.missing': 'Backup missing',
  'backup.failed': 'Backup failed',
  'drill.overdue': 'Restore drill overdue',
  'action.stuck': 'Action stuck',
}

export const signalTone = (kind: Schemas.SignalKind): Signal['tone'] =>
  ERROR_KINDS.includes(kind) ? 'er' : 'wa'

export const toSignal = (
  signal: Schemas.Signal,
  dataPlaneOf: (subject: Schemas.SignalSubject) => string
): Signal => ({
  id: signal.id,
  tone: signalTone(signal.kind),
  title: signal.message,
  detail: `${KIND_LABELS[signal.kind]} · ${formatStamp(signal.opened_at)}`,
  dataPlane: dataPlaneOf(signal.subject),
})
