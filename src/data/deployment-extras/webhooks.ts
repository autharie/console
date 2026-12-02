import type { Schemas } from '@/api/api.client'
import { FEATURED_DEPLOYMENT_ID } from '@/data/ids'
import { DAY, HOUR, MINUTE, ago } from './clock'
import { fakeSecret } from './secrets'

export const WEBHOOK_REALMS = ['master', 'customers', 'staff']

const eventsOf = (group: string, names: string[]): Schemas.WebhookEventInfo[] =>
  names.map((name) => ({ group, name: `${group}.${name}` }))

export const WEBHOOK_EVENTS: Schemas.WebhookEventInfo[] = [
  ...eventsOf('user', [
    'created',
    'updated',
    'deleted',
    'enabled',
    'disabled',
    'password_reset',
    'role_assigned',
    'role_unassigned',
  ]),
  ...eventsOf('auth', ['login', 'login_failed', 'logout', 'token_refreshed', 'account_locked']),
  ...eventsOf('client', ['created', 'updated', 'deleted', 'secret_rotated']),
  ...eventsOf('role', ['created', 'updated', 'deleted']),
  ...eventsOf('group', ['created', 'deleted', 'member_added', 'member_removed']),
  ...eventsOf('realm', ['created', 'updated', 'deleted']),
]

const webhook = (
  deploymentId: string,
  entry: Pick<
    Schemas.WebhookView,
    'id' | 'name' | 'realm' | 'endpoint' | 'events' | 'headers' | 'state' | 'created_at'
  > &
    Partial<Schemas.WebhookView>
): Schemas.WebhookView => ({
  deployment_id: deploymentId,
  updated_at: entry.created_at,
  requests: [],
  ...entry,
})

export function webhooksFor(deploymentId: string): Schemas.WebhookView[] {
  switch (deploymentId) {
    case FEATURED_DEPLOYMENT_ID:
      return [
        webhook(deploymentId, {
          id: 'wh_billing',
          name: 'Sync users to billing',
          description: 'Keeps the billing tool’s customer list in step with the realm.',
          realm: 'master',
          endpoint: 'https://billing.ferrislabs.example/hooks/autharie',
          events: ['user.created', 'user.updated', 'user.deleted', 'user.disabled'],
          headers: ['Authorization'],
          state: { phase: 'Active', ferriskey_id: 'fk_wh_7a21' },
          secret_version: 2,
          secret_received_at: ago(3 * DAY),
          created_at: ago(8 * DAY),
          updated_at: ago(3 * DAY),
          requests: [
            {
              id: 'req_rotate_1',
              kind: 'rotate_secret',
              phase: 'done',
              webhook_id: 'wh_billing',
              created_at: ago(3 * DAY + MINUTE),
              updated_at: ago(3 * DAY),
            },
          ],
        }),
        webhook(deploymentId, {
          id: 'wh_slack',
          name: 'Slack security alerts',
          description: 'Posts failed logins and locked accounts to #security.',
          realm: 'master',
          endpoint: 'https://hooks.ferrislabs.example/slack/T01/B02',
          events: ['auth.login_failed', 'auth.account_locked', 'user.password_reset'],
          headers: [],
          state: { phase: 'Active', ferriskey_id: 'fk_wh_7a22' },
          secret_version: 1,
          secret_received_at: ago(6 * DAY),
          created_at: ago(6 * DAY),
        }),
        webhook(deploymentId, {
          id: 'wh_audit',
          name: 'Audit log shipper',
          realm: 'customers',
          endpoint: 'https://audit.ferrislabs.example/ingest/autharie',
          events: [
            'auth.login',
            'auth.logout',
            'auth.token_refreshed',
            'client.created',
            'client.secret_rotated',
            'role.created',
            'role.updated',
          ],
          headers: ['X-Tenant', 'X-Api-Key'],
          state: { phase: 'Active', ferriskey_id: 'fk_wh_7a23' },
          secret_version: 1,
          secret_received_at: ago(4 * DAY),
          created_at: ago(4 * DAY),
        }),
        webhook(deploymentId, {
          id: 'wh_crm',
          name: 'Legacy CRM sync',
          realm: 'staff',
          endpoint: 'https://crm.internal.ferrislabs.example/webhooks/identity',
          events: ['user.created', 'group.member_added'],
          headers: [],
          state: {
            phase: 'Failed',
            reason: 'The endpoint resolves to a private address, which FerrisKey refuses to call.',
          },
          created_at: ago(2 * DAY),
        }),
      ]
    case 'dep_auth_staging':
      return [
        webhook(deploymentId, {
          id: 'wh_staging_echo',
          name: 'Staging echo',
          description: 'Prints every event so a developer can look at the payloads.',
          realm: 'master',
          endpoint: 'https://echo.dev.ferrislabs.example/in',
          events: ['user.created', 'auth.login', 'auth.login_failed'],
          headers: [],
          state: { phase: 'Active', ferriskey_id: 'fk_wh_91c0' },
          secret_version: 1,
          secret_received_at: ago(HOUR),
          created_at: ago(HOUR),
        }),
      ]
    default:
      return []
  }
}

type Row = [
  event: string,
  status: Schemas.DeliveryStatus,
  attempts: number,
  code: number | null,
  error: string | null,
  minutesAgo: number,
]

const HEALTHY: Row[] = [
  ['user.created', 'delivering', 1, null, null, 1],
  ['user.updated', 'succeeded', 1, 200, null, 7],
  ['user.updated', 'succeeded', 1, 200, null, 19],
  ['user.disabled', 'failed', 5, 503, 'Service Unavailable: upstream is restarting', 41],
  ['user.created', 'succeeded', 2, 200, null, 66],
  ['user.updated', 'succeeded', 1, 204, null, 130],
  ['user.deleted', 'succeeded', 1, 200, null, 215],
  ['user.updated', 'failed', 5, null, 'Timed out after 10 s waiting for a response', 340],
  ['user.created', 'succeeded', 1, 200, null, 410],
  ['user.updated', 'succeeded', 1, 200, null, 720],
  ['user.created', 'succeeded', 1, 201, null, 1260],
  ['user.disabled', 'succeeded', 1, 200, null, 1900],
  ['user.updated', 'failed', 5, 410, 'Gone: this hook was disabled on the receiving side', 2700],
  ['user.created', 'succeeded', 1, 200, null, 3100],
]

const NOISY: Row[] = [
  ['auth.login_failed', 'succeeded', 1, 200, null, 4],
  ['auth.login_failed', 'succeeded', 1, 200, null, 11],
  ['auth.account_locked', 'succeeded', 1, 200, null, 12],
  ['auth.login_failed', 'failed', 5, 404, 'Not Found: the Slack channel was archived', 95],
  ['user.password_reset', 'succeeded', 1, 200, null, 230],
  ['auth.login_failed', 'pending', 0, null, null, 0],
]

const SHIPPER: Row[] = [
  ['auth.login', 'succeeded', 1, 202, null, 0],
  ['auth.login', 'succeeded', 1, 202, null, 1],
  ['auth.token_refreshed', 'succeeded', 1, 202, null, 2],
  ['auth.login', 'succeeded', 1, 202, null, 3],
  ['auth.logout', 'succeeded', 1, 202, null, 5],
  [
    'client.secret_rotated',
    'failed',
    3,
    401,
    'Unauthorized: the X-Api-Key header was rejected',
    31,
  ],
  ['auth.login', 'succeeded', 1, 202, null, 44],
  ['role.updated', 'succeeded', 1, 202, null, 90],
]

const ECHO: Row[] = [
  ['auth.login', 'succeeded', 1, 200, null, 3],
  ['user.created', 'succeeded', 1, 200, null, 9],
  ['auth.login_failed', 'succeeded', 1, 200, null, 22],
]

const ROWS: Record<string, Row[]> = {
  wh_billing: HEALTHY,
  wh_slack: NOISY,
  wh_audit: SHIPPER,
  wh_staging_echo: ECHO,
}

export function deliveriesFor(webhookId: string): Schemas.WebhookDelivery[] {
  return (ROWS[webhookId] ?? []).map(
    ([event, status, attempts, code, error, minutesAgo], index) => ({
      webhook_id: webhookId,
      delivery_id: `dlv_${webhookId.slice(3)}_${String(index + 1).padStart(3, '0')}`,
      event,
      status,
      attempt_count: attempts,
      last_status_code: code,
      last_error: error,
      created_at: ago(minutesAgo * MINUTE),
      updated_at: ago(Math.max(minutesAgo - 1, 0) * MINUTE),
    })
  )
}

/** Stands in for the signing secret FerrisKey generates; stable per webhook and version. */
export const secretOf = (webhookId: string, version: number) =>
  fakeSecret('whsec_', `${webhookId}:${version}`)
