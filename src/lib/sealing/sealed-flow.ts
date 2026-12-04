import { isApiError } from '@/api/api-error'

import { generateSealingKeyPair, type SealingJwk } from './sealing'

export const POLL_INTERVAL_MS = 2000
const FIRST_POLL_MS = 250

export const pollDelay = (attempt: number) =>
  Math.min(POLL_INTERVAL_MS, FIRST_POLL_MS * (attempt + 1))
export const IAM_TIMEOUT_MS = 90_000
export const CREDENTIAL_TIMEOUT_MS = 15 * 60_000

export type Poll<T> = { state: 'pending' } | { state: 'ready'; value: T }

export type SealedAnswer<T> = { privateKey: CryptoKey; requestId: string; value: T }

export type SealedFlowDeps<T, R = SealedAnswer<T>> = {
  request: (key: SealingJwk) => Promise<string>
  poll: (requestId: string) => Promise<Poll<T>>
  open?: (answer: SealedAnswer<T>) => Promise<R>
  sleep: (ms: number, signal?: AbortSignal) => Promise<void>
  now: () => number
  timeoutMs: number
  signal?: AbortSignal
}

export const GONE_MESSAGE = 'The answer was already delivered. Ask again.'
export const EXPIRED_MESSAGE = 'The request expired before the answer arrived. Try again.'
export const TIMEOUT_MESSAGE = 'The data plane did not answer in time. Try again.'

export const sleepFor = (ms: number, signal?: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    if (signal?.aborted) return reject(signal.reason)
    const timer = setTimeout(resolve, ms)
    signal?.addEventListener(
      'abort',
      () => {
        clearTimeout(timer)
        reject(signal.reason)
      },
      { once: true }
    )
  })

async function pollOnce<T>(
  deps: Pick<SealedFlowDeps<T, unknown>, 'poll'>,
  requestId: string
): Promise<Poll<T>> {
  try {
    return await deps.poll(requestId)
  } catch (error) {
    if (isApiError(error) && error.status === 410) throw new Error(GONE_MESSAGE)
    if (isApiError(error) && error.status === 404) throw new Error(EXPIRED_MESSAGE)
    throw error
  }
}

export async function runSealedFlow<T, R = SealedAnswer<T>>(
  deps: SealedFlowDeps<T, R>
): Promise<R> {
  const keys = await generateSealingKeyPair()
  deps.signal?.throwIfAborted()
  const requestId = await deps.request(keys.publicJwk)
  const deadline = deps.now() + deps.timeoutMs
  for (let attempt = 0; deps.now() < deadline; attempt += 1) {
    await deps.sleep(pollDelay(attempt), deps.signal)
    deps.signal?.throwIfAborted()
    const answer = await pollOnce(deps, requestId)
    deps.signal?.throwIfAborted()
    if (answer.state === 'ready') {
      const sealed: SealedAnswer<T> = {
        privateKey: keys.privateKey,
        requestId,
        value: answer.value,
      }
      return deps.open ? deps.open(sealed) : (sealed as R)
    }
  }
  throw new Error(TIMEOUT_MESSAGE)
}

export type UntilOptions = {
  intervalMs: number
  timeoutMs: number
  signal?: AbortSignal
  sleep?: (ms: number, signal?: AbortSignal) => Promise<void>
  now?: () => number
}

export async function until<T>(
  read: () => Promise<T>,
  done: (value: T) => boolean,
  options: UntilOptions
): Promise<T | null> {
  const { intervalMs, timeoutMs, signal, sleep = sleepFor, now = Date.now } = options
  const deadline = now() + timeoutMs
  while (now() < deadline) {
    await sleep(intervalMs, signal)
    signal?.throwIfAborted()
    const value = await read()
    signal?.throwIfAborted()
    if (done(value)) return value
  }
  return null
}
