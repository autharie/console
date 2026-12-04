import type { Schemas } from '@/api/api.client'
import { formatStamp } from './format'

export type DowntimeRow = { start: string; end: string; duration: string }

export const percentText = (window: Schemas.UptimeWindow): string =>
  window.uptime_percent == null ? '—' : `${window.uptime_percent.toFixed(2)}%`

export function durationText(seconds: number): string {
  const total = Math.max(0, Math.round(seconds))
  const days = Math.floor(total / 86400)
  const hours = Math.floor((total % 86400) / 3600)
  const minutes = Math.floor((total % 3600) / 60)
  if (days > 0) return `${days}d ${hours}h`
  if (hours > 0) return `${hours}h ${minutes}m`
  if (minutes > 0) return `${minutes}m`
  return `${total}s`
}

const seconds = (from: string, to: Date) => (to.getTime() - new Date(from).getTime()) / 1000

function toDowntimeRow(interval: Schemas.DowntimeInterval, now: Date): DowntimeRow {
  const end = interval.ended_at ?? null
  const length =
    interval.duration_seconds ?? seconds(interval.started_at, end ? new Date(end) : now)
  return {
    start: formatStamp(interval.started_at),
    end: end ? formatStamp(end) : 'ongoing',
    duration: durationText(length),
  }
}

export const toDowntimeRows = (
  intervals: ReadonlyArray<Schemas.DowntimeInterval>,
  now: Date
): DowntimeRow[] => [...intervals].reverse().map((interval) => toDowntimeRow(interval, now))
