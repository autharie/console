import type { ExitReasonCount } from '../types'

export const EXIT_REASON_COUNTS: ExitReasonCount[] = [
  { reason: 'Too expensive', count: 9 },
  { reason: 'Project finished', count: 14 },
  { reason: 'Missing feature', count: 6 },
  { reason: 'Technical problems', count: 4 },
  { reason: 'Moving to another solution', count: 5 },
  { reason: 'Other', count: 3 },
]

export const EXIT_REASON_LABEL: Record<string, string> = {
  'Project finished or test is over': 'Project finished',
  'A feature is missing': 'Missing feature',
}
