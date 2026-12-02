import type { Schemas } from '@/api/api.client'
import { HOUR, MINUTE, ago } from './helpers'
import { PLANE } from './dataplanes'

export const STUCK_ACTION = 'act_7d41c0e2'

function signal(
  entry: Pick<Schemas.Signal, 'kind' | 'subject' | 'message'> & { openedAgo: number }
): Schemas.Signal {
  const key = `${entry.kind}:${entry.subject.id}`

  return {
    id: `sig_${key.replace(/[^a-z0-9]/gi, '_')}`,
    dedup_key: key,
    kind: entry.kind,
    subject: entry.subject,
    message: entry.message,
    opened_at: ago(entry.openedAgo),
    last_seen_at: ago(MINUTE),
  }
}

/** Newest first, the way the platform lists them. */
export const SIGNALS: Schemas.Signal[] = [
  signal({
    kind: 'deployment.unreachable',
    subject: { kind: 'deployment', id: 'dep_tessera_prod' },
    message: 'tessera-prod has not answered its health probe for 31 minutes.',
    openedAgo: 31 * MINUTE,
  }),
  signal({
    kind: 'dataplane.heartbeat_stale',
    subject: { kind: 'dataplane', id: PLANE.amsterdam },
    message: 'nl-ams has not reported since its credential was re-issued 41 minutes ago.',
    openedAgo: 33 * MINUTE,
  }),
  signal({
    kind: 'backup.failed',
    subject: { kind: 'deployment', id: 'dep_nw_customers' },
    message: 'The last archive failed: object storage answered 503 three times.',
    openedAgo: 2 * HOUR + 10 * MINUTE,
  }),
  signal({
    kind: 'action.stuck',
    subject: { kind: 'action', id: STUCK_ACTION },
    message: 'An upgrade to 0.1.3 has been leased to nl-ams for 2 hours and never pulled.',
    openedAgo: 2 * HOUR + 30 * MINUTE,
  }),
  signal({
    kind: 'backup.missing',
    subject: { kind: 'deployment', id: 'dep_lumen_prod' },
    message: 'No archive has been taken for 3 days; the schedule expects one every night.',
    openedAgo: 20 * HOUR,
  }),
  signal({
    kind: 'drill.overdue',
    subject: { kind: 'deployment', id: 'dep_nw_employees' },
    message: 'The last verified restore is 35 days old; the policy is 30.',
    openedAgo: 29 * HOUR,
  }),
]
