import { describe, expect, it, vi } from 'vitest'

import { ApiError } from '@/api/api-error'

import {
  EXPIRED_MESSAGE,
  GONE_MESSAGE,
  POLL_INTERVAL_MS,
  pollDelay,
  TIMEOUT_MESSAGE,
  runSealedFlow,
  sleepFor,
  until,
  type Poll,
  type SealedFlowDeps,
} from './sealed-flow'

function clock() {
  let time = 0
  return { now: () => time, sleep: async (ms: number) => void (time += ms) }
}

type Deps = SealedFlowDeps<string, string>

function deps(poll: Deps['poll'], timeoutMs = 90_000): Deps {
  return {
    request: async () => 'request-1',
    poll,
    timeoutMs,
    open: async (a) => a.value,
    ...clock(),
  }
}

describe('runSealedFlow', () => {
  it('sends only a public key and returns the value once the answer is ready', async () => {
    const request = vi.fn(async () => 'request-1')
    const answers: Poll<string>[] = [
      { state: 'pending' },
      { state: 'pending' },
      { state: 'ready', value: 'sealed' },
    ]
    const poll = vi.fn(async () => answers.shift() as Poll<string>)
    const result = await runSealedFlow({ ...deps(poll), request })
    expect(result).toBe('sealed')
    expect(poll).toHaveBeenCalledTimes(3)
    const sent = (request.mock.calls[0] as unknown as [Record<string, unknown>])[0]
    expect(sent).toMatchObject({ kty: 'RSA', alg: 'RSA-OAEP-256' })
    expect(sent.d).toBeUndefined()
  })

  it('maps 410 and 404 to the readable messages', async () => {
    await expect(
      runSealedFlow(
        deps(async () => {
          throw new ApiError(410, 'E_GONE', 'gone')
        })
      )
    ).rejects.toThrow(GONE_MESSAGE)
    await expect(
      runSealedFlow(
        deps(async () => {
          throw new ApiError(404, 'E_NOT_FOUND', 'nope')
        })
      )
    ).rejects.toThrow(EXPIRED_MESSAGE)
  })

  it('keeps the data plane message of a 422', async () => {
    await expect(
      runSealedFlow(
        deps(async () => {
          throw new ApiError(422, 'E_UNPROCESSABLE', 'realm not found')
        })
      )
    ).rejects.toThrow('realm not found')
  })

  it('gives up when the deadline passes', async () => {
    await expect(runSealedFlow(deps(async () => ({ state: 'pending' }), 6000))).rejects.toThrow(
      TIMEOUT_MESSAGE
    )
  })

  it('stops when aborted', async () => {
    const controller = new AbortController()
    controller.abort(new Error('aborted'))
    await expect(
      runSealedFlow({
        ...deps(async () => ({ state: 'pending' })),
        signal: controller.signal,
      })
    ).rejects.toThrow('aborted')
  })

  it('hands the private key only to open', async () => {
    const open = vi.fn(async (answer: { privateKey: CryptoKey; requestId: string }) => {
      expect(answer.privateKey.extractable).toBe(false)
      return answer.requestId
    })
    const result = await runSealedFlow({
      ...deps(async () => ({ state: 'ready', value: 'v' })),
      open,
    })
    expect(result).toBe('request-1')
    expect(open).toHaveBeenCalledTimes(1)
  })

  it('stops polling when aborted while waiting', async () => {
    const controller = new AbortController()
    const poll = vi.fn(async (): Promise<Poll<string>> => ({ state: 'pending' }))
    const run = runSealedFlow({
      ...deps(poll),
      sleep: (ms, signal) => sleepFor(ms, signal),
      signal: controller.signal,
    })
    setTimeout(() => controller.abort(new Error('cancelled')), 10)
    await expect(run).rejects.toThrow('cancelled')
    expect(poll).not.toHaveBeenCalled()
  })

  it('does not open an answer that arrives after the abort', async () => {
    const controller = new AbortController()
    const open = vi.fn(async () => 'x')
    const run = runSealedFlow({
      ...deps(async () => {
        controller.abort(new Error('cancelled'))
        return { state: 'ready', value: 'v' }
      }),
      open,
      signal: controller.signal,
    })
    await expect(run).rejects.toThrow('cancelled')
    expect(open).not.toHaveBeenCalled()
  })
})

describe('until', () => {
  it('returns the first value that is done', async () => {
    const values = [1, 2, 3]
    const result = await until(
      async () => values.shift() as number,
      (v) => v === 2,
      { intervalMs: 10, timeoutMs: 1000, ...clock() }
    )
    expect(result).toBe(2)
  })

  it('returns null at the deadline', async () => {
    const result = await until(
      async () => 0,
      () => false,
      { intervalMs: 10, timeoutMs: 50, ...clock() }
    )
    expect(result).toBeNull()
  })

  it('rejects when aborted during the sleep', async () => {
    const controller = new AbortController()
    const read = vi.fn(async () => 0)
    const run = until(read, () => false, {
      intervalMs: 1000,
      timeoutMs: 5000,
      signal: controller.signal,
    })
    controller.abort(new Error('cancelled'))
    await expect(run).rejects.toThrow('cancelled')
    expect(read).not.toHaveBeenCalled()
  })
})

describe('pollDelay', () => {
  it('starts fast and settles at the steady interval', () => {
    expect([0, 1, 2, 3].map(pollDelay)).toEqual([250, 500, 750, 1000])
    expect(pollDelay(50)).toBe(POLL_INTERVAL_MS)
  })
})
