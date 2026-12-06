import type { Schemas } from '@/api/api.client'

/** Why no version can be picked, or `undefined` when one can. */
export function versionsNote(
  answer: Schemas.DataplaneVersionsResponse | undefined
): string | undefined {
  if (!answer) return undefined
  if (!answer.minimum)
    return 'Upgrades are off: DATAPLANE_UPGRADE_MIN_VERSION is not set on the control plane.'
  if (!answer.data.length) return `No version at or above ${answer.minimum} is published yet.`
  return undefined
}

/** The version picked, or the newest when the one picked is not offered. */
export const pickedVersion = (picked: string, offered: ReadonlyArray<string>): string =>
  offered.includes(picked) ? picked : (offered[0] ?? '')
