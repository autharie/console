import type { Schemas } from '@/api/api.client'
import { NOT_OPENED } from '@/lib/sealing'

export {
  fromBase64Url,
  generateSealingKeyPair,
  NOT_AN_ENVELOPE,
  NOT_OPENED,
  openEnvelope,
  type SealingKeyPair,
} from '@/lib/sealing'

export type AdminCredentials = { clientId: string; clientSecret: string }

export function parseCredentials(json: string): AdminCredentials {
  const value: unknown = JSON.parse(json)
  if (typeof value !== 'object' || value === null) throw new Error(NOT_OPENED)
  const { client_id: clientId, client_secret: clientSecret } = value as Record<string, unknown>
  if (typeof clientId !== 'string' || typeof clientSecret !== 'string') throw new Error(NOT_OPENED)
  return { clientId, clientSecret }
}

export const IAM_POLL_MS = 1000
export const IAM_POLL_MAX_MS = 5 * 60_000

export const isSealed = (
  response: Schemas.IamResultResponse
): response is { data: Schemas.IamSealedResult } => 'envelope' in response.data
