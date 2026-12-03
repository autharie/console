import { describe, expect, it } from 'vitest'

import {
  fromBase64Url,
  generateSealingKeyPair,
  NOT_AN_ENVELOPE,
  NOT_OPENED,
  openEnvelope,
  parseCredentials,
} from './iam-sealed'

const b64 = (bytes: ArrayBuffer | Uint8Array) =>
  btoa(String.fromCharCode(...new Uint8Array(bytes)))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '')

async function seal(publicJwk: { n: string; e: string }, requestId: string, clear: string) {
  const publicKey = await crypto.subtle.importKey(
    'jwk',
    { kty: 'RSA', n: publicJwk.n, e: publicJwk.e, alg: 'RSA-OAEP-256', ext: true },
    { name: 'RSA-OAEP', hash: 'SHA-256' },
    false,
    ['encrypt']
  )
  const aes = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, true, ['encrypt'])
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const ct = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv, additionalData: new TextEncoder().encode(requestId) },
    aes,
    new TextEncoder().encode(clear)
  )
  const ek = await crypto.subtle.encrypt(
    { name: 'RSA-OAEP' },
    publicKey,
    await crypto.subtle.exportKey('raw', aes)
  )
  return { v: 1, alg: 'RSA-OAEP-256+A256GCM', ek: b64(ek), iv: b64(iv), ct: b64(ct) }
}

describe('sealed IAM answers', () => {
  it('generates a public key the data plane can seal to, and opens the answer', async () => {
    const keys = await generateSealingKeyPair()
    expect(keys.publicJwk).toMatchObject({ kty: 'RSA', alg: 'RSA-OAEP-256' })
    expect(keys.publicJwk).not.toHaveProperty('d')
    const envelope = await seal(
      keys.publicJwk,
      'req-1',
      '{"client_id":"sa-1","client_secret":"s3"}'
    )
    const clear = await openEnvelope(keys.privateKey, 'req-1', envelope)
    expect(parseCredentials(clear)).toEqual({ clientId: 'sa-1', clientSecret: 's3' })
  })

  it('refuses an answer bound to another request id', async () => {
    const keys = await generateSealingKeyPair()
    const envelope = await seal(keys.publicJwk, 'req-1', '{}')
    await expect(openEnvelope(keys.privateKey, 'req-2', envelope)).rejects.toThrow(NOT_OPENED)
  })

  it('refuses something that is not an envelope', async () => {
    const keys = await generateSealingKeyPair()
    await expect(openEnvelope(keys.privateKey, 'r', null)).rejects.toThrow(NOT_AN_ENVELOPE)
    await expect(openEnvelope(keys.privateKey, 'r', { v: 2 })).rejects.toThrow(NOT_AN_ENVELOPE)
    await expect(
      openEnvelope(keys.privateKey, 'r', {
        v: 1,
        alg: 'RSA-OAEP-256+A256GCM',
        ek: '!',
        iv: 'a',
        ct: 'b',
      })
    ).rejects.toThrow(NOT_AN_ENVELOPE)
  })

  it('rejects credentials without both fields', () => {
    expect(() => parseCredentials('{"client_id":"x"}')).toThrow(NOT_OPENED)
    expect(() => parseCredentials('1')).toThrow(NOT_OPENED)
  })

  it('decodes base64url', () => {
    expect(Array.from(fromBase64Url('AQAB'))).toEqual([1, 0, 1])
  })
})
