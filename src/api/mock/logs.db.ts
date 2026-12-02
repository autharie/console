import type { Schemas } from '@/api/api.client'
import { deploymentActions } from '@/data/observability/actions'
import { buildLogEvents, type LogEvent } from '@/data/observability/log-events'

interface LogsDb {
  eventsAt: (now: number) => LogEvent[]
  actionsAt: (now: number, deploymentId: string) => Schemas.Action[]
}

let built: { now: number; events: LogEvent[] } | null = null

export const logsDb: LogsDb = {
  eventsAt: (now) => {
    if (built?.now !== now) built = { now, events: buildLogEvents(now) }
    return built.events
  },
  actionsAt: (now, deploymentId) => deploymentActions(now, deploymentId),
}
