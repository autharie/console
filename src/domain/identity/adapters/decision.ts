import type { Schemas } from '@/api/api.client'
import type { Policy } from '@/domain/shared/types'

export type DecisionRow = {
  key: string
  agent: string
  tool: string
  tone: 'ok' | 'er'
  label: string
  time: string
}

const CLOCK = new Intl.DateTimeFormat('en-US', {
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
})
const DAY = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' })

export function decisionTime(iso: string, now: number): string {
  const at = new Date(iso)
  if (Number.isNaN(at.getTime())) return '—'
  return now - at.getTime() < 864e5 ? CLOCK.format(at) : DAY.format(at)
}

function decisionLabel(
  decision: Schemas.AgentDecision,
  policies: ReadonlyArray<Pick<Policy, 'id'>>
): string {
  const numbers = decision.policies
    .map((id) => policies.findIndex((p) => p.id === id) + 1)
    .filter((n) => n > 0)
    .map((n) => `#${n}`)
  if (decision.decision === 'allow') {
    return numbers.length ? `Allowed by ${numbers.join(', ')}` : 'Allowed'
  }
  if (decision.reason) return `Denied: ${decision.reason}`
  return numbers.length ? `Denied by ${numbers.join(', ')}` : 'Denied'
}

export const toDecisionRow = (
  decision: Schemas.AgentDecision,
  policies: ReadonlyArray<Pick<Policy, 'id'>>,
  now: number
): DecisionRow => ({
  key: decision.request_id,
  agent: decision.agent,
  tool: decision.tool ?? decision.method,
  tone: decision.decision === 'allow' ? 'ok' : 'er',
  label: decisionLabel(decision, policies),
  time: decisionTime(decision.time, now),
})
