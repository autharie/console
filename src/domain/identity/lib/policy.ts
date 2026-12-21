import type { Policy, PolicySegment } from '@/domain/shared/types'

import type { PolicyEntry, SimInput, SimResult } from '../types'

type PolicyMatch = Policy['match']

export type SentenceWords = {
  tool?: (name: string) => string | undefined
  agent?: (id: string) => string
}

export const WEEKDAY_HOURS = 'Mon to Fri, 08:00 to 19:00'

export function policySegments(
  effect: Policy['effect'],
  match: PolicyMatch,
  words: SentenceWords = {}
): PolicySegment[] {
  const any = match.agent === '*'
  const agent: PolicySegment = any
    ? { text: effect === 'forbid' ? 'No agent' : 'Every agent' }
    : { text: words.agent?.(match.agent) ?? match.agent, kind: 'strong' }
  const phrases = match.tools.map((tool) => words.tool?.(tool))
  const plain = phrases.every((phrase) => phrase !== undefined)
  const can = effect === 'forbid' && !any ? ' cannot ' : ' can '
  const tools: PolicySegment[] = []
  match.tools.forEach((tool, i) => {
    if (i > 0) tools.push({ text: i === match.tools.length - 1 ? ' and ' : ', ' })
    const phrase = phrases[i]
    tools.push(
      plain && phrase ? { text: phrase, kind: 'tool', title: tool } : { text: tool, kind: 'code' }
    )
  })
  const segments: PolicySegment[] = [agent, { text: plain ? can : `${can}call ` }, ...tools]
  if (match.weekdayHours) segments.push({ text: `, ${WEEKDAY_HOURS}` })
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
    return { allowed: false, by: forbid, why: `Refused by policy #${forbid + 1}.` }
  }
  const permit = policies.findIndex(
    (p) => p.effect === 'permit' && who(p) && p.match.tools.includes(input.tool)
  )
  if (permit >= 0 && policies[permit].match.weekdayHours && !weekday) {
    return {
      allowed: false,
      by: permit,
      why: `Policy #${permit + 1} allows it only ${WEEKDAY_HOURS}.`,
    }
  }
  if (permit >= 0) {
    const hours = policies[permit].match.weekdayHours ? `, ${WEEKDAY_HOURS}` : ''
    return { allowed: true, by: permit, why: `Allowed by policy #${permit + 1}${hours}.` }
  }
  return { allowed: false, why: 'No policy allows it yet.' }
}
