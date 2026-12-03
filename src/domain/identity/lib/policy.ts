import type { Policy, PolicySegment } from '@/domain/shared/types'

import type { PolicyEntry, SimInput, SimResult } from '../types'

type PolicyMatch = Policy['match']

export function policySegments(effect: Policy['effect'], match: PolicyMatch): PolicySegment[] {
  const any = match.agent === '*'
  const agent: PolicySegment = any
    ? { text: effect === 'forbid' ? 'No agent' : 'Every agent' }
    : { text: match.agent, kind: 'strong' }
  const verb = effect === 'forbid' && !any ? ' cannot call ' : ' can call '
  const tools: PolicySegment[] = []
  match.tools.forEach((tool, i) => {
    if (i > 0) tools.push({ text: i === match.tools.length - 1 ? ' and ' : ', ' })
    tools.push({ text: tool, kind: 'code' })
  })
  const segments: PolicySegment[] = [
    agent,
    { text: verb },
    ...tools,
    { text: ' on realm ' },
    { text: 'customers', kind: 'strong' },
  ]
  if (match.weekdayHours) segments.push({ text: ', weekdays 08:00–19:00' })
  return segments
}

export function cedarOf(effect: Policy['effect'], match: PolicyMatch): string {
  const principal = match.agent === '*' ? 'principal' : `principal == Agent::"${match.agent}"`
  const action =
    match.tools.length > 1
      ? `action in [${match.tools.map((t) => `Action::"${t}"`).join(', ')}]`
      : `action == Action::"${match.tools[0]}"`
  const when = match.weekdayHours
    ? '\nwhen {\n  context.time.weekday in [1, 2, 3, 4, 5] &&\n  context.time.hour >= 8 && context.time.hour < 19\n}'
    : ''
  return `${effect}(\n  ${principal},\n  ${action},\n  resource in Realm::"customers"\n)${when};`
}

export function evaluateCall(policies: readonly PolicyEntry[], input: SimInput): SimResult {
  const who = (p: PolicyEntry) => p.match.agent === '*' || p.match.agent === input.agent
  const weekday = input.when === 'wk'
  const forbid = policies.findIndex(
    (p) =>
      p.effect === 'forbid' &&
      who(p) &&
      p.match.tools.includes(input.tool) &&
      (!p.match.weekdayHours || weekday)
  )
  if (forbid >= 0) {
    const every = policies[forbid].match.agent === '*' ? ' for every agent' : ''
    return { allowed: false, why: `Policy #${forbid + 1} forbids ${input.tool}${every}.` }
  }
  const permit = policies.findIndex(
    (p) => p.effect === 'permit' && who(p) && p.match.tools.includes(input.tool)
  )
  if (permit >= 0 && policies[permit].match.weekdayHours && !weekday) {
    return {
      allowed: false,
      why: `Policy #${permit + 1} matches, but only on weekdays 08:00–19:00.`,
    }
  }
  if (permit >= 0) return { allowed: true, why: `Permitted by policy #${permit + 1}.` }
  return { allowed: false, why: 'No permit policy matches this agent and tool.' }
}

export const DECISIONS = [
  {
    agent: 'support-bot',
    tool: 'users.reset_password',
    tone: 'ok',
    label: 'Allowed by #1',
    time: '09:38',
  },
  { agent: 'support-bot', tool: 'users.delete', tone: 'er', label: 'Denied by #3', time: '09:12' },
  {
    agent: 'billing-agent',
    tool: 'invoices.create',
    tone: 'ok',
    label: 'Allowed by #2',
    time: '08:57',
  },
  {
    agent: 'support-bot',
    tool: 'users.read',
    tone: 'er',
    label: 'Denied: outside hours',
    time: 'Nov 29',
  },
] as const
