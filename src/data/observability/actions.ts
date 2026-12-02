import type { Schemas } from '@/api/api.client'
import { DAY, HOUR, MINUTE } from './seeded'

function action(
  id: string,
  type: string,
  deploymentId: string,
  at: string,
  by: Schemas.ActionSource
): Schemas.Action {
  return {
    id,
    action_type: type,
    dataplane_id: 'dp_fr_par_1',
    deployment_id: deploymentId,
    metadata: { constraints: {}, created_at: at, source: by },
    payload: { data: {} },
    status: { Published: { at } },
    target: { id: deploymentId, kind: 'Deployment' },
    version: 1,
  }
}

/**
 * What this deployment did lately, as the audit trail reads back: the marks
 * the log histogram draws beside its bars.
 */
export function deploymentActions(now: number, deploymentId: string): Schemas.Action[] {
  const user: Schemas.ActionSource = { User: { user_id: 'usr_baptiste' } }
  const ago = (ms: number) => new Date(now - ms).toISOString()

  return [
    action('act_1', 'deployment.network_access', deploymentId, ago(34 * MINUTE), user),
    action('act_2', 'deployment.backup', deploymentId, ago(3 * HOUR), user),
    action('act_3', 'deployment.restore_drill', deploymentId, ago(11 * HOUR), user),
    action('act_4', 'deployment.upgrade', deploymentId, ago(2 * DAY), user),
    action('act_5', 'deployment.iam_settings', deploymentId, ago(3 * DAY + 2 * HOUR), user),
    action('act_6', 'deployment.resize', deploymentId, ago(12 * DAY), user),
  ]
}
