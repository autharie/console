import type { Schemas } from '@/api/api.client'
import { SEARCH_LEVELS, type SearchLevel } from '@/domain/logs/search'
import { toHit, type LogEvent } from './log-events'
import { MINUTE, fingerprintOf } from './seeded'

/** The most lines one search hands back, however many matched. */
const MAX_HITS = 200
const BUCKETS = 60

export interface LogQuery {
  /** The instant the window ends at. */
  now: number
  windowMinutes: number
  floor: SearchLevel
  text: string
}

function clears(event: LogEvent, floor: SearchLevel): boolean {
  // Lines the platform could not classify are always included.
  if (event.level === 'unknown') return true

  return SEARCH_LEVELS.indexOf(event.level) >= SEARCH_LEVELS.indexOf(floor)
}

function answers(event: LogEvent, text: string): boolean {
  const wanted = text.trim().toLowerCase()
  if (wanted === '') return true

  return event.message.toLowerCase().includes(wanted) || event.source.toLowerCase().includes(wanted)
}

function matching(events: LogEvent[], query: LogQuery): LogEvent[] {
  const from = query.now - query.windowMinutes * MINUTE

  return events.filter(
    (event) =>
      event.at >= from &&
      event.at < query.now &&
      clears(event, query.floor) &&
      answers(event, query.text)
  )
}

function countBy(values: string[]): Schemas.LogFacetBucket[] {
  const counts = new Map<string, number>()
  for (const value of values) counts.set(value, (counts.get(value) ?? 0) + 1)

  return [...counts].map(([value, count]) => ({ value, count }))
}

export function searchLogs(
  events: LogEvent[],
  query: LogQuery,
  deploymentId: string
): Schemas.LogSearchResult {
  const found = matching(events, query)
  const from = query.now - query.windowMinutes * MINUTE
  const width = (query.now - from) / BUCKETS

  const counts = new Array<number>(BUCKETS).fill(0)
  for (const event of found) {
    counts[Math.min(BUCKETS - 1, Math.floor((event.at - from) / width))] += 1
  }

  return {
    total_hits: found.length,
    hits: found
      .slice(-MAX_HITS)
      .reverse()
      .map((event) => toHit(event, deploymentId)),
    buckets: counts.map((count, index) => ({
      start: new Date(from + index * width).toISOString(),
      count,
    })),
    facets: {
      level: countBy(found.map((event) => event.level)),
      source: countBy(found.map((event) => event.source)),
      deployment_id: found.length > 0 ? [{ value: deploymentId, count: found.length }] : [],
    },
  }
}

export function groupLogs(events: LogEvent[], query: LogQuery): Schemas.LogGroupResult {
  const found = matching(events, query)
  const span = query.windowMinutes * MINUTE

  // "New" is relative to the span right before this one, as the hint on the
  // badge says: a signature that was already there is not news.
  const before = new Set(
    events
      .filter((event) => event.at >= query.now - 2 * span && event.at < query.now - span)
      .map((event) => event.signature)
  )

  const groups = new Map<string, { count: number; sample: LogEvent }>()
  for (const event of found) {
    const group = groups.get(event.signature)
    if (group) {
      group.count += 1
      if (event.at > group.sample.at) group.sample = event
    } else {
      groups.set(event.signature, { count: 1, sample: event })
    }
  }

  return {
    signatures: [...groups]
      .map(([signature, { count, sample }]) => ({
        count,
        fingerprint: fingerprintOf(signature),
        is_new: !before.has(signature),
        sample_message: sample.message,
      }))
      .sort((left, right) => right.count - left.count),
  }
}
