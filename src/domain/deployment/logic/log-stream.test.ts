import { describe, expect, it, vi } from 'vitest'

import {
  attemptAfter,
  backoffMs,
  HEALTHY_MS,
  dropOverlap,
  KEPT_LINES,
  keepRecent,
  readFrames,
  readLogStream,
  StreamRefused,
  toSessionEnd,
  toStreamLine,
  whyNotReopened,
  whyRefused,
} from './log-stream'

const line = (at: string, message = 'm') => ({ at, source: 's', message })

describe('log stream', () => {
  it('splits whole frames and keeps the incomplete tail', () => {
    const { frames, rest } = readFrames(
      'event: line\ndata: {"message":"a"}\n\nevent: ended\ndata: {"reason":"finished"}\n\nevent: li'
    )
    expect(frames).toEqual([
      { event: 'line', data: '{"message":"a"}' },
      { event: 'ended', data: '{"reason":"finished"}' },
    ])
    expect(rest).toBe('event: li')
  })

  it('reads lines and defaults the missing fields', () => {
    expect(
      toStreamLine({
        event: 'line',
        data: '{"message":"x","source":"gateway","at":"2026-12-02T10:00:00Z"}',
      })
    ).toEqual({
      at: '2026-12-02T10:00:00Z',
      source: 'gateway',
      message: 'x',
    })
    expect(toStreamLine({ event: 'line', data: '{"message":"x"}' })?.source).toBe('unknown')
    expect(toStreamLine({ event: 'line', data: '{"nope":1}' })).toBeNull()
    expect(toStreamLine({ event: 'line', data: 'not json' })).toBeNull()
    expect(toStreamLine({ event: 'ended', data: '{}' })).toBeNull()
  })

  it('reads the end reason, treating an unknown one as finished', () => {
    expect(toSessionEnd({ event: 'ended', data: '{"reason":"silent"}' })).toBe('silent')
    expect(toSessionEnd({ event: 'ended', data: '{"reason":"weird"}' })).toBe('finished')
    expect(toSessionEnd({ event: 'ended', data: 'x' })).toBe('finished')
    expect(toSessionEnd({ event: 'line', data: '{}' })).toBeNull()
  })

  it('drops the overlap with what is already held but keeps repeated lines past the frontier', () => {
    const held = [line('2026-12-02T10:00:00Z', 'a'), line('2026-12-02T10:00:01Z', 'b')]
    const arriving = [
      line('2026-12-02T10:00:00Z', 'a'),
      line('2026-12-02T10:00:01Z', 'b'),
      line('2026-12-02T10:00:02Z', 'b'),
    ]
    expect(dropOverlap(held, arriving)).toEqual([line('2026-12-02T10:00:02Z', 'b')])
    expect(dropOverlap([], arriving)).toEqual(arriving)
  })

  it('keeps the newest 2000 lines', () => {
    const held = Array.from({ length: KEPT_LINES }, (_, i) => line('2026-12-02T10:00:00Z', `h${i}`))
    const kept = keepRecent(held, [line('2026-12-02T10:00:05Z', 'new')])
    expect(kept).toHaveLength(KEPT_LINES)
    expect(kept[kept.length - 1]?.message).toBe('new')
    expect(kept[0]?.message).toBe('h1')
  })

  it('never reconnects at once and caps the wait at 15 s', () => {
    expect([0, 1, 2, 3, 4, 10].map(backoffMs)).toEqual([1000, 1000, 2000, 4000, 8000, 15000])
  })

  it('resets the attempt count only after a sustained healthy session', () => {
    expect(attemptAfter(3, 500)).toBe(4)
    expect(attemptAfter(3, null)).toBe(4)
    expect(attemptAfter(3, HEALTHY_MS)).toBe(1)
  })

  it('accepts CRLF separators', () => {
    const { frames, rest } = readFrames(
      'event: line\r\ndata: {"message":"a"}\r\n\r\nevent: ended\r\ndata: {}\r\n\r\nev'
    )
    expect(frames.map((f) => f.event)).toEqual(['line', 'ended'])
    expect(rest).toBe('ev')
  })

  it('cancels the reader when the session ends', async () => {
    const cancel = vi.fn(() => Promise.resolve())
    const chunks = [new TextEncoder().encode('event: ended\ndata: {"reason":"silent"}\n\n')]
    const reader = {
      read: () =>
        Promise.resolve(chunks.length ? { done: false, value: chunks.shift() } : { done: true }),
      cancel,
    }
    vi.stubGlobal('fetch', () =>
      Promise.resolve({ ok: true, status: 200, body: { getReader: () => reader } })
    )
    const outcome = await readLogStream({
      url: 'http://x',
      token: 't',
      signal: new AbortController().signal,
      onLines: () => undefined,
    })
    expect(outcome).toEqual({ kind: 'ended', reason: 'silent' })
    expect(cancel).toHaveBeenCalledTimes(1)
    vi.unstubAllGlobals()
  })

  it('refuses a 401 open without a body read', async () => {
    vi.stubGlobal('fetch', () => Promise.resolve({ ok: false, status: 401, body: null }))
    await expect(
      readLogStream({
        url: 'http://x',
        token: 't',
        signal: new AbortController().signal,
        onLines: () => undefined,
      })
    ).rejects.toBeInstanceOf(StreamRefused)
    expect(whyRefused(401)).toContain('expired')
    vi.unstubAllGlobals()
  })

  it('explains endings and refusals', () => {
    expect(whyNotReopened({ kind: 'ended', reason: 'unreadable' })).toContain('no pods')
    expect(whyNotReopened({ kind: 'ended', reason: 'silent' })).toBeNull()
    expect(whyNotReopened({ kind: 'dropped' })).toBeNull()
    expect(whyRefused(403)).toContain('may not')
    expect(whyRefused(404)).toContain('no longer exists')
    expect(whyRefused(500)).toContain('HTTP 500')
  })
})
