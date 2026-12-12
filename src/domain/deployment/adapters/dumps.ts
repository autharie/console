import type { Schemas } from '@/api/api.client'
import type { ConfirmOptions } from '@/components/mockup/layer'

import { agoText } from './audit'
import { formatSize, stampLabel } from './backups'

export type DumpRow = { name: string; taken: string; size: string }

export type DumpStatusLine = { tone: 'in' | 'ok' | 'er'; text: string }

const NAME = /^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})Z$/

export const isFreeOffer = (offer: Schemas.Offer | null | undefined): boolean => offer === 'free'

export type BackupsSections = 'dumps' | 'archives'

export const sectionsOf = (offer: Schemas.Offer | null | undefined): BackupsSections =>
  isFreeOffer(offer) ? 'dumps' : 'archives'

export function dumpDateLabel(name: string): string {
  const match = NAME.exec(name)
  if (!match) return name
  const [, year, month, day, hour, minute, second] = match
  return stampLabel(`${year}-${month}-${day}T${hour}:${minute}:${second}Z`)
}

export const dumpRows = (dumps: ReadonlyArray<Schemas.Dump>): DumpRow[] =>
  dumps.map((d) => ({
    name: d.name,
    taken: stampLabel(d.taken_at),
    size: formatSize(d.size_bytes),
  }))

export function restoreStatusLine(
  restore: Schemas.DumpRestore | null | undefined,
  now: number
): DumpStatusLine | null {
  if (!restore) return null
  const date = dumpDateLabel(restore.dump)
  if (restore.status === 'requested') return { tone: 'in', text: `Restoring the dump of ${date}…` }
  if (restore.status === 'succeeded') {
    const when = restore.finished_at ? `, ${agoText(restore.finished_at, now).toLowerCase()}` : ''
    return { tone: 'ok', text: `Restored from the dump of ${date}${when}` }
  }
  const reason = restore.reason ? `: ${restore.reason}` : ''
  return { tone: 'er', text: `The restore of ${date} failed${reason}` }
}

export const canRestore = (
  status: Schemas.DeploymentStatus | undefined,
  restore: Schemas.DumpRestore | null | undefined
): boolean => status === 'successful' && restore?.status !== 'requested'

export function restoreBlockedReason(
  status: Schemas.DeploymentStatus | undefined,
  restore: Schemas.DumpRestore | null | undefined
): string | null {
  if (restore?.status === 'requested') return 'A restore is already running'
  if (status !== 'successful') return 'The deployment is not running'
  return null
}

export function dumpRestoreConfirm(
  deploymentName: string,
  dump: string,
  onConfirm: () => void
): ConfirmOptions {
  const date = dumpDateLabel(dump)
  return {
    title: `Restore the dump of ${date}?`,
    body: `The data of ${deploymentName} is replaced by the dump of ${date}. Everything changed since ${date} is lost. Sign-ins are unavailable while the restore runs, usually a few minutes. If the restore fails, the data is left as it was.`,
    confirmLabel: 'Restore',
    danger: true,
    typeToConfirm: deploymentName,
    onConfirm,
  }
}
