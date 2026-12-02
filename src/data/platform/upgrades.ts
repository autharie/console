import type { Schemas } from '@/api/api.client'
import { OWNER_ID } from '@/data/ids'
import { DAY, HOUR, MINUTE, ago } from './helpers'
import { PLANE } from './dataplanes'
import { STUCK_ACTION } from './signals'

/** The version the newest campaign rolls out. */
export const CURRENT_TARGET = '0.1.3'

interface Request {
  id: string
  dataplaneId: string
  targetVersion: string
  status: Schemas.ActionStatus
  createdAgo: number
  leasedUntil?: string
}

export function upgradeAction(request: Request): Schemas.Action {
  return {
    id: request.id,
    action_type: 'dataplane.upgrade',
    dataplane_id: request.dataplaneId,
    target: { id: request.dataplaneId, kind: 'DataPlane' },
    version: 1,
    status: request.status,
    leased_until: request.leasedUntil ?? null,
    payload: {
      data: {
        target_version: request.targetVersion,
        components: 'all',
        strategy: 'rolling',
        max_unavailable: 1,
      },
    },
    metadata: {
      constraints: {},
      source: { User: { user_id: OWNER_ID } },
      created_at: ago(request.createdAgo),
    },
  }
}

const agent = (dataplaneId: string) => `herald-${dataplaneId.slice(0, 8)}`

/**
 * Three campaigns, newest first.
 *
 * 0.1.3 is under way: Paris and FerrisLabs' own cluster are done, Frankfurt has pulled it and not yet
 * published, Amsterdam was leased the action and is not reporting, and Warsaw
 * is still being created so its request waits. 0.1.2 went through the shared
 * clusters (the dedicated one was installed at 0.1.2 and sits out campaigns);
 * 0.1.1 failed once on Amsterdam and was retried by the next campaign.
 */
export const UPGRADES: Schemas.DataplaneUpgradeActions[] = [
  {
    dataplane_id: PLANE.paris,
    actions: [
      upgradeAction({
        id: 'act_3a90b1d4',
        dataplaneId: PLANE.paris,
        targetVersion: CURRENT_TARGET,
        createdAgo: 3 * HOUR,
        status: { Published: { at: ago(2 * HOUR + 38 * MINUTE) } },
      }),
      upgradeAction({
        id: 'act_91c4e7a2',
        dataplaneId: PLANE.paris,
        targetVersion: '0.1.2',
        createdAgo: 18 * DAY,
        status: { Published: { at: ago(18 * DAY - 22 * MINUTE) } },
      }),
    ],
  },
  {
    dataplane_id: PLANE.frankfurt,
    actions: [
      upgradeAction({
        id: 'act_b05d28f6',
        dataplaneId: PLANE.frankfurt,
        targetVersion: CURRENT_TARGET,
        createdAgo: 3 * HOUR,
        status: { Pulled: { agent_id: agent(PLANE.frankfurt), at: ago(14 * MINUTE) } },
      }),
      upgradeAction({
        id: 'act_6e12c9b0',
        dataplaneId: PLANE.frankfurt,
        targetVersion: '0.1.2',
        createdAgo: 18 * DAY,
        status: { Published: { at: ago(18 * DAY - 41 * MINUTE) } },
      }),
    ],
  },
  {
    dataplane_id: PLANE.amsterdam,
    actions: [
      upgradeAction({
        id: STUCK_ACTION,
        dataplaneId: PLANE.amsterdam,
        targetVersion: CURRENT_TARGET,
        createdAgo: 3 * HOUR,
        status: { Leased: { until: ago(2 * HOUR) } },
        leasedUntil: ago(2 * HOUR),
      }),
      upgradeAction({
        id: 'act_e4f81a37',
        dataplaneId: PLANE.amsterdam,
        targetVersion: '0.1.2',
        createdAgo: 17 * DAY,
        status: { Published: { at: ago(17 * DAY - 9 * MINUTE) } },
      }),
      upgradeAction({
        id: 'act_08bd5c63',
        dataplaneId: PLANE.amsterdam,
        targetVersion: '0.1.1',
        createdAgo: 31 * DAY,
        status: { Failed: { at: ago(31 * DAY - 15 * MINUTE), reason: 'Timeout' } },
      }),
    ],
  },
  {
    dataplane_id: PLANE.ferrislabs,
    actions: [
      upgradeAction({
        id: 'act_d2b6f417',
        dataplaneId: PLANE.ferrislabs,
        targetVersion: CURRENT_TARGET,
        createdAgo: 3 * HOUR,
        status: { Published: { at: ago(2 * HOUR + 20 * MINUTE) } },
      }),
    ],
  },
  {
    dataplane_id: PLANE.warsaw,
    actions: [
      upgradeAction({
        id: 'act_c7a3490e',
        dataplaneId: PLANE.warsaw,
        targetVersion: CURRENT_TARGET,
        createdAgo: 3 * HOUR,
        status: 'Pending',
      }),
    ],
  },
]
