import type { Schemas } from '@/api/api.client'
import type { Policy } from '@/domain/shared/types'

import { cedarOf, policySegments } from '../lib/policy'

type Match = Policy['match']

const EFFECTS = ['permit', 'forbid'] as const

function effectOf(policy: Schemas.AgentPolicy): Policy['effect'] {
  const fromRule = policy.rule?.effect
  if (fromRule === 'permit' || fromRule === 'forbid') return fromRule
  const first = policy.cedar.trim().split(/[\s(]/)[0]
  return EFFECTS.find((effect) => effect === first) ?? 'permit'
}

function matchOf(policy: Schemas.AgentPolicy): Match | null {
  const raw = policy.rule?.match
  if (typeof raw !== 'object' || raw === null) return null
  const candidate = raw as Record<string, unknown>
  const tools = candidate.tools
  if (typeof candidate.agent !== 'string') return null
  if (!Array.isArray(tools) || tools.some((tool) => typeof tool !== 'string')) return null
  return {
    agent: candidate.agent,
    tools: tools as string[],
    ...(candidate.weekdayHours === true ? { weekdayHours: true } : {}),
  }
}

export function policyNote(policy: Pick<Schemas.AgentPolicy, 'phase' | 'message'>): string {
  if (policy.phase === 'Applied') return 'Applied'
  if (!policy.phase) return policy.message ?? 'Waiting for the data plane'
  const label = policy.phase === 'Pending' ? 'Applying' : policy.phase
  return policy.message ? `${label}: ${policy.message}` : label
}

export function toPolicy(policy: Schemas.AgentPolicy): Policy {
  const effect = effectOf(policy)
  const match = matchOf(policy)
  return {
    id: policy.id,
    effect,
    segments: match
      ? policySegments(effect, match)
      : [{ text: policy.cedar.replace(/\s+/g, ' ').trim(), kind: 'code' }],
    match: match ?? { agent: '', tools: [] },
    note: policyNote(policy),
  }
}

export function sortPolicies(policies: readonly Schemas.AgentPolicy[]): Schemas.AgentPolicy[] {
  return [...policies].sort((a, b) => a.created_at.localeCompare(b.created_at))
}

export const hasPendingPolicy = (policies: readonly Schemas.AgentPolicy[]) =>
  policies.some((policy) => policy.phase === 'Pending' || !policy.phase)

export function policyName(effect: Policy['effect'], match: Match, suffix: string): string {
  const tool = match.tools[0] ?? 'any'
  const agent = match.agent === '*' ? 'any' : match.agent
  return `${effect}-${agent}-${tool}-${suffix}`.replace(/[^A-Za-z0-9_.-]+/g, '-').slice(0, 100)
}

export function toPolicyRequest(
  effect: Policy['effect'],
  match: Match,
  name: string
): Schemas.AgentPolicyRequest {
  return {
    name,
    enabled: true,
    cedar: cedarOf(effect, match),
    description: null,
    rule: { effect, match },
  }
}
