import type { Schemas } from '@/api/api.client'
import type { Policy } from '@/domain/shared/types'

import { AGENT_TOOLS, POLICY_AGENTS } from '../data/constants'
import { toPolicyRequest } from './policy'

export type PolicyForm = {
  effect: Policy['effect']
  agent: string
  tools: string[]
  when: 'any' | 'wk'
}

export function policyFormOf(policy: Schemas.AgentPolicy): PolicyForm | null {
  const rule = policy.rule
  if (typeof rule !== 'object' || rule === null) return null
  if (rule.effect !== 'permit' && rule.effect !== 'forbid') return null
  const match = rule.match
  if (typeof match !== 'object' || match === null) return null
  const candidate = match as Record<string, unknown>
  const { agent, tools } = candidate
  if (typeof agent !== 'string' || !POLICY_AGENTS.some(([id]) => id === agent)) return null
  if (!Array.isArray(tools) || tools.length === 0) return null
  const known = tools.filter(
    (tool): tool is string => typeof tool === 'string' && AGENT_TOOLS.includes(tool)
  )
  if (known.length !== tools.length) return null
  return {
    effect: rule.effect,
    agent,
    tools: known,
    when: candidate.weekdayHours === true ? 'wk' : 'any',
  }
}

export const canEditPolicy = (policy: Schemas.AgentPolicy) => policyFormOf(policy) !== null

export function updateBody(
  policy: Schemas.AgentPolicy,
  form: PolicyForm
): Schemas.AgentPolicyRequest | null {
  if (!canEditPolicy(policy)) return null
  const match =
    form.when === 'wk'
      ? { agent: form.agent, tools: form.tools, weekdayHours: true }
      : { agent: form.agent, tools: form.tools }
  return {
    ...toPolicyRequest(form.effect, match, policy.name),
    enabled: policy.enabled,
    description: policy.description ?? null,
  }
}
