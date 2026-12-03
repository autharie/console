export type StreamLine = { at: string; source: string; message: string }

export type SessionEnd = 'finished' | 'unreadable' | 'silent'

export type StreamOutcome = { kind: 'ended'; reason: SessionEnd } | { kind: 'dropped' }

export const KEPT_LINES = 2000
export const MAX_SINCE_MINUTES = 60

export type Frame = { event: string; data: string }

export function readFrames(buffer: string): { frames: Frame[]; rest: string } {
  const parts = buffer.replace(/\r\n/g, '\n').split('\n\n')
  const rest = parts.pop() ?? ''
  const frames: Frame[] = []
  for (const part of parts) {
    let event = 'message'
    const data: string[] = []
    for (const line of part.split('\n')) {
      if (line.startsWith('event:')) event = line.slice(6).trim()
      else if (line.startsWith('data:')) data.push(line.slice(5).trim())
    }
    if (data.length > 0) frames.push({ event, data: data.join('\n') })
  }
  return { frames, rest }
}

const ENDS: SessionEnd[] = ['finished', 'unreadable', 'silent']

export function toSessionEnd(frame: Frame): SessionEnd | null {
  if (frame.event !== 'ended') return null
  try {
    const reason: unknown = (JSON.parse(frame.data) as { reason?: unknown }).reason
    return ENDS.find((e) => e === reason) ?? 'finished'
  } catch {
    return 'finished'
  }
}

export function toStreamLine(frame: Frame): StreamLine | null {
  if (frame.event !== 'line') return null
  try {
    const parsed = JSON.parse(frame.data) as { at?: unknown; source?: unknown; message?: unknown }
    if (typeof parsed.message !== 'string') return null
    return {
      at: typeof parsed.at === 'string' ? parsed.at : new Date().toISOString(),
      source: typeof parsed.source === 'string' ? parsed.source : 'unknown',
      message: parsed.message,
    }
  } catch {
    return null
  }
}

const fingerprint = (line: StreamLine) => `${line.at}\u0000${line.source}\u0000${line.message}`

export function dropOverlap(held: StreamLine[], arriving: StreamLine[]): StreamLine[] {
  const last = held[held.length - 1]
  if (last === undefined) return arriving
  const frontier = Date.parse(last.at)
  const seen = new Set(held.map(fingerprint))
  return arriving.filter((line) => Date.parse(line.at) > frontier || !seen.has(fingerprint(line)))
}

export const BACKOFF_MIN_MS = 1000
export const BACKOFF_MAX_MS = 15_000
export const HEALTHY_MS = 30_000

export const backoffMs = (attempt: number): number =>
  Math.min(BACKOFF_MIN_MS * 2 ** Math.max(attempt - 1, 0), BACKOFF_MAX_MS)

export const attemptAfter = (attempt: number, openForMs: number | null): number =>
  openForMs !== null && openForMs >= HEALTHY_MS ? 1 : attempt + 1

export const keepRecent = (held: StreamLine[], arriving: StreamLine[]): StreamLine[] => {
  const all = [...held, ...arriving]
  return all.length <= KEPT_LINES ? all : all.slice(all.length - KEPT_LINES)
}

export function whyNotReopened(outcome: StreamOutcome): string | null {
  return outcome.kind === 'ended' && outcome.reason === 'unreadable'
    ? 'This deployment has no pods that can be read. Nothing to follow until it is running again.'
    : null
}

export function whyRefused(status: number): string {
  if (status === 403) return 'You may not read this deployment’s logs.'
  if (status === 401) return 'Your session has expired. Sign in again to follow the logs.'
  if (status === 404) return 'This deployment no longer exists.'
  return `The control plane refused the read (HTTP ${status}).`
}

export class StreamRefused extends Error {
  readonly status: number
  constructor(status: number) {
    super(`HTTP ${status}`)
    this.name = 'StreamRefused'
    this.status = status
  }
}

export type StreamOptions = {
  url: string
  token: string
  signal: AbortSignal
  onLines: (lines: StreamLine[]) => void
  onOpen?: () => void
}

export async function readLogStream(options: StreamOptions): Promise<StreamOutcome> {
  const response = await fetch(options.url, {
    headers: { Authorization: `Bearer ${options.token}`, Accept: 'text/event-stream' },
    signal: options.signal,
  })
  if (!response.ok || !response.body) throw new StreamRefused(response.status)
  options.onOpen?.()
  const decoder = new TextDecoder()
  const reader = response.body.getReader()
  let buffer = ''
  try {
    for (;;) {
      const { done, value } = await reader.read()
      if (done) return { kind: 'dropped' }
      buffer += decoder.decode(value, { stream: true })
      const { frames, rest } = readFrames(buffer)
      buffer = rest
      const lines = frames.map(toStreamLine).filter((l): l is StreamLine => l !== null)
      if (lines.length > 0) options.onLines(lines)
      for (const frame of frames) {
        const reason = toSessionEnd(frame)
        if (reason !== null) return { kind: 'ended', reason }
      }
    }
  } finally {
    await reader.cancel().catch(() => undefined)
  }
}
