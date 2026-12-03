import type { Schemas } from '@/api/api.client'

export type SealingJwk = Schemas.SealingJwk

export type SealingKeyPair = { privateKey: CryptoKey; publicJwk: SealingJwk }

const ALGORITHM = 'RSA-OAEP-256+A256GCM'
const MODULUS_BITS = 2048
const PUBLIC_EXPONENT = new Uint8Array([1, 0, 1])
const IV_BYTES = 12
const TAG_BYTES = 16
const AES_KEY_BYTES = 32
const BASE64URL = /^[A-Za-z0-9_-]+$/

export const NOT_AN_ENVELOPE = 'The answer is not a sealed envelope this console understands.'
export const NOT_OPENED = 'The answer could not be opened.'

export function fromBase64Url(value: string): Uint8Array<ArrayBuffer> {
  const base64 = value.replace(/-/g, '+').replace(/_/g, '/')
  const raw = atob(base64 + '='.repeat((4 - (base64.length % 4)) % 4))
  const bytes = new Uint8Array(raw.length)
  for (let index = 0; index < raw.length; index += 1) bytes[index] = raw.charCodeAt(index)
  return bytes
}

export function toBase64Url(bytes: ArrayBuffer | Uint8Array): string {
  const view = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes)
  let raw = ''
  for (const byte of view) raw += String.fromCharCode(byte)
  return btoa(raw).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

export async function generateSealingKeyPair(): Promise<SealingKeyPair> {
  const pair = await crypto.subtle.generateKey(
    {
      name: 'RSA-OAEP',
      modulusLength: MODULUS_BITS,
      publicExponent: PUBLIC_EXPONENT,
      hash: 'SHA-256',
    },
    false,
    ['encrypt', 'decrypt']
  )
  const jwk = await crypto.subtle.exportKey('jwk', pair.publicKey)
  if (!jwk.n || !jwk.e) throw new Error('The browser did not export a public key.')
  return {
    privateKey: pair.privateKey,
    publicJwk: { kty: 'RSA', n: jwk.n, e: jwk.e, alg: 'RSA-OAEP-256' },
  }
}

function field(value: Record<string, unknown>, name: string): string {
  const found = value[name]
  if (typeof found !== 'string' || !BASE64URL.test(found) || found.length % 4 === 1) {
    throw new Error(NOT_AN_ENVELOPE)
  }
  return found
}

type Parts = {
  ek: Uint8Array<ArrayBuffer>
  iv: Uint8Array<ArrayBuffer>
  ct: Uint8Array<ArrayBuffer>
}

function parts(value: unknown): Parts {
  if (typeof value !== 'object' || value === null) throw new Error(NOT_AN_ENVELOPE)
  const candidate = value as Record<string, unknown>
  if (candidate.v !== 1 || candidate.alg !== ALGORITHM) throw new Error(NOT_AN_ENVELOPE)
  const ek = fromBase64Url(field(candidate, 'ek'))
  const iv = fromBase64Url(field(candidate, 'iv'))
  const ct = fromBase64Url(field(candidate, 'ct'))
  if (iv.length !== IV_BYTES || ct.length < TAG_BYTES) throw new Error(NOT_AN_ENVELOPE)
  return { ek, iv, ct }
}

export async function openEnvelope(
  privateKey: CryptoKey,
  requestId: string,
  envelope: unknown
): Promise<string> {
  const { ek, iv, ct } = parts(envelope)
  try {
    const raw = await crypto.subtle.decrypt({ name: 'RSA-OAEP' }, privateKey, ek)
    if (raw.byteLength !== AES_KEY_BYTES) throw new Error(NOT_OPENED)
    const aesKey = await crypto.subtle.importKey('raw', raw, { name: 'AES-GCM' }, false, [
      'decrypt',
    ])
    const clear = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv, additionalData: new TextEncoder().encode(requestId) },
      aesKey,
      ct
    )
    return new TextDecoder('utf-8', { fatal: true }).decode(clear)
  } catch {
    throw new Error(NOT_OPENED)
  }
}

export async function openSealed(privateKey: CryptoKey, sealed: string): Promise<string> {
  try {
    const clear = await crypto.subtle.decrypt(
      { name: 'RSA-OAEP' },
      privateKey,
      fromBase64Url(sealed)
    )
    return new TextDecoder('utf-8', { fatal: true }).decode(clear)
  } catch {
    throw new Error(NOT_OPENED)
  }
}
