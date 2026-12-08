import type { Schemas } from '@/api/api.client'
import { reasonLabel } from '@/domain/shared/adapters/exit-survey'
import { formatStamp } from './format'

export const RECENT_LIMIT = 20

export type ExitReasonRow = { reason: string; count: number; share: number; width: number }

export type ExitAnswerRow = {
  id: string
  date: string
  reason: string
  score: string
  comment: string
}

export type ExitView = {
  total: number
  average: string
  reasons: ExitReasonRow[]
  recent: ExitAnswerRow[]
}

export const shareOf = (count: number, total: number): number =>
  total > 0 ? Math.round((count / total) * 100) : 0

export const averageText = (average: number | null | undefined): string =>
  typeof average === 'number' && Number.isFinite(average) ? `${average.toFixed(1)} / 5` : '—'

export const scoreText = (score: number | null | undefined): string =>
  typeof score === 'number' ? `${score} / 5` : '—'

export function toExitView(summary: Schemas.ExitSurveySummaryResponse['data']): ExitView {
  const sorted = [...summary.reasons].sort((a, b) => b.count - a.count)
  const max = Math.max(...sorted.map((r) => r.count), 1)
  return {
    total: summary.total,
    average: averageText(summary.average_score),
    reasons: sorted.map((r) => ({
      reason: reasonLabel(r.reason),
      count: r.count,
      share: shareOf(r.count, summary.total),
      width: (r.count / max) * 100,
    })),
    recent: summary.recent.slice(0, RECENT_LIMIT).map((a) => ({
      id: a.id,
      date: formatStamp(a.created_at),
      reason: reasonLabel(a.reason),
      score: scoreText(a.score),
      comment: a.comment?.trim() || '—',
    })),
  }
}
