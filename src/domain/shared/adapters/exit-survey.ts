import type { Schemas } from '@/api/api.client'

export type ExitReasonCode = Schemas.ExitReason

export const MAX_COMMENT = 1000

export const EXIT_REASONS: ReadonlyArray<{ code: ExitReasonCode; label: string }> = [
  { code: 'project_finished', label: 'Project finished or test is over' },
  { code: 'too_expensive', label: 'Too expensive' },
  { code: 'feature_missing', label: 'A feature is missing' },
  { code: 'technical_problems', label: 'Technical problems' },
  { code: 'moving_away', label: 'Moving to another solution' },
  { code: 'other', label: 'Other' },
]

export const EXIT_SCORES = [
  { value: 1, label: 'Not at all' },
  { value: 2, label: '' },
  { value: 3, label: 'Maybe' },
  { value: 4, label: '' },
  { value: 5, label: 'Definitely' },
]

export type SurveyAnswers = {
  reason: ExitReasonCode | ''
  score: number
  comment: string
}

export const EMPTY_ANSWERS: SurveyAnswers = { reason: '', score: 0, comment: '' }

export const reasonLabel = (code: string): string =>
  EXIT_REASONS.find((r) => r.code === code)?.label ?? code

export function surveyBody(
  deploymentId: string,
  answers: SurveyAnswers
): Schemas.CreateExitSurveyRequest | null {
  if (!answers.reason) return null
  const comment = answers.comment
    .replace(/\r\n?/g, '\n')
    .replace(/\t/g, ' ')
    .trim()
    .slice(0, MAX_COMMENT)
  const score = answers.score >= 1 && answers.score <= 5 ? answers.score : undefined
  return {
    deployment_id: deploymentId,
    reason: answers.reason,
    ...(score === undefined ? {} : { score }),
    ...(comment ? { comment } : {}),
  }
}
