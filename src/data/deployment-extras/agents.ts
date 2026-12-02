import { compileRule } from '@/domain/agents/compile-rule'
import { POLICY_TEMPLATES } from '@/domain/agents/policy-templates'
import { BUILTIN_CATALOGUE } from '@/domain/agents/tool-catalogue'
import type {
  AgentClient,
  AgentDecision,
  AgentPolicy,
  AgentServer,
  AgentSettings,
  DiscoveredTool,
  Registry,
  RuleModel,
} from '@/domain/agents/types'
import { FEATURED_DEPLOYMENT_ID } from '@/data/ids'
import { DAY, HOUR, MINUTE, ago } from './clock'

export const AGENT_REALMS = ['master', 'customers', 'staff']
export const MCP_URL = 'https://iam.autharie.dev/mcp'

export interface AgentsFixture {
  settings: AgentSettings
  registry: Registry
  policies: AgentPolicy[]
  servers: AgentServer[]
  decisions: AgentDecision[]
}

/* ---------------------------------------------------------------- settings */

function settingsFor(deploymentId: string): AgentSettings {
  switch (deploymentId) {
    case FEATURED_DEPLOYMENT_ID:
      return {
        enabled: true,
        realm: 'master',
        mcp_url: MCP_URL,
        organisation_mcp_enabled: true,
        status: { phase: 'Ready', gateway_client_ready: true, updated_at: ago(3 * HOUR) },
      }
    case 'dep_sandbox_test':
      return {
        enabled: true,
        realm: 'master',
        organisation_mcp_enabled: true,
        status: {
          phase: 'Failed',
          gateway_client_ready: false,
          message:
            'The gateway client could not be created in the realm: the deployment is not running.',
          updated_at: ago(40 * MINUTE),
        },
      }
    default:
      return { enabled: false, realm: 'master', organisation_mcp_enabled: true }
  }
}

/* ---------------------------------------------------------------- registry */

const client = (
  clientId: string,
  entry: Pick<AgentClient, 'source' | 'kind' | 'access'> & Partial<AgentClient>
): AgentClient => ({ client_id: clientId, ...entry })

function registryFor(deploymentId: string): Registry {
  if (deploymentId !== FEATURED_DEPLOYMENT_ID) {
    return { approval_required: false, data: [], truncated: false }
  }

  return {
    approval_required: true,
    truncated: false,
    data: [
      client('claude-desktop', {
        name: 'Claude Desktop',
        source: 'dynamic',
        kind: 'delegated',
        access: 'approved',
        created_at: ago(8 * DAY),
        last_seen_at: ago(4 * MINUTE),
      }),
      client('cursor-mcp', {
        name: 'Cursor',
        source: 'dynamic',
        kind: 'delegated',
        access: 'approved',
        created_at: ago(5 * DAY),
        last_seen_at: ago(2 * HOUR),
      }),
      client('chatgpt-connector', {
        name: 'ChatGPT connector',
        source: 'metadata_document',
        kind: 'delegated',
        access: 'pending',
        created_at: ago(40 * MINUTE),
        last_seen_at: ago(12 * MINUTE),
      }),
      client('https://agents.partner.example/.well-known/client.json', {
        name: 'Partner support copilot',
        source: 'metadata_document',
        kind: 'delegated',
        access: 'pending',
        created_at: ago(25 * MINUTE),
        last_seen_at: ago(25 * MINUTE),
      }),
      client('nightly-report', {
        name: 'Nightly backup report',
        source: 'autharie',
        kind: 'autonomous',
        access: 'approved',
        created_at: ago(6 * DAY),
        last_seen_at: ago(6 * HOUR),
      }),
      client('n8n-onboarding', {
        name: 'n8n onboarding flow',
        source: 'autharie',
        kind: 'autonomous',
        access: 'approved',
        created_at: ago(3 * DAY),
        last_seen_at: ago(1 * DAY),
      }),
      client('mcp-inspector-4f2a', {
        source: 'seen',
        kind: 'delegated',
        access: 'blocked',
        last_seen_at: ago(3 * DAY),
      }),
    ],
  }
}

/* ---------------------------------------------------------------- policies */

const template = (id: string) => {
  const found = POLICY_TEMPLATES.find((entry) => entry.id === id)
  if (!found) throw new Error(`unknown policy template ${id}`)
  return found.build(BUILTIN_CATALOGUE)
}

function cedarOf(rule: RuleModel): string {
  const compiled = compileRule(rule)
  return compiled.ok ? compiled.cedar : ''
}

function policy(
  id: string,
  entry: Pick<AgentPolicy, 'name' | 'enabled' | 'created_at'> & Partial<AgentPolicy>,
  rule?: RuleModel
): AgentPolicy {
  return {
    id,
    updated_at: entry.created_at,
    cedar: rule ? cedarOf(rule) : '',
    ...(rule ? { rule } : {}),
    ...entry,
  }
}

function policiesFor(deploymentId: string): AgentPolicy[] {
  if (deploymentId !== FEATURED_DEPLOYMENT_ID) return []

  const readOnly = template('read-only')
  const destructive = template('block-destructive')
  const admins = template('admins-ferriskey')

  return [
    policy(
      'pol_read_only',
      { ...readOnly, enabled: true, phase: 'Applied', created_at: ago(8 * DAY) },
      readOnly.rule
    ),
    policy(
      'pol_no_destructive',
      { ...destructive, enabled: true, phase: 'Applied', created_at: ago(8 * DAY) },
      destructive.rule
    ),
    policy(
      'pol_admins',
      { ...admins, enabled: true, phase: 'Applied', created_at: ago(7 * DAY) },
      admins.rule
    ),
    policy(
      'pol_support_crm',
      {
        name: 'Support reads the CRM on weekdays',
        description: 'The support group may use every tool of the CRM server during working hours.',
        enabled: true,
        phase: 'Applied',
        created_at: ago(4 * DAY),
      },
      {
        version: 1,
        effect: 'permit',
        who: { kind: 'groups', groups: ['support'] },
        agents: { kind: 'any' },
        what: { kind: 'server', server: 'crm' },
        when: { weekdays: [1, 2, 3, 4, 5], hours: { from: 8, to: 19 } },
      }
    ),
    policy(
      'pol_nightly',
      {
        name: 'Nightly report agent',
        description: 'The autonomous reporting agent reads deployment status, logs and backups.',
        enabled: true,
        phase: 'Pending',
        created_at: ago(2 * MINUTE),
      },
      {
        version: 1,
        effect: 'permit',
        who: { kind: 'agents', clientIds: ['nightly-report'] },
        agents: { kind: 'any' },
        what: {
          kind: 'tools',
          tools: ['autharie/get_deployment', 'autharie/get_recent_logs', 'autharie/list_backups'],
        },
        when: null,
      }
    ),
    policy('pol_team_beta', {
      name: 'Beta testers may list teams',
      description: 'Written by hand against an entity type this realm does not have.',
      enabled: true,
      phase: 'Invalid',
      message: 'Unknown entity type FerrisKey::Team in the policy scope.',
      created_at: ago(1 * DAY),
      cedar:
        'permit (\n  principal in FerrisKey::Team::"beta",\n  action == FerrisKey::Action::"call_tool",\n  resource == FerrisKey::Tool::"ferriskey/list_groups"\n);',
    }),
    policy(
      'pol_writes_draft',
      {
        name: 'Let users create accounts through agents',
        description: 'Switched off until the onboarding flow is reviewed.',
        enabled: false,
        created_at: ago(2 * DAY),
      },
      {
        version: 1,
        effect: 'permit',
        who: { kind: 'roles', roles: ['hr-admin'] },
        agents: { kind: 'clients', clientIds: ['n8n-onboarding'] },
        what: { kind: 'tools', tools: ['ferriskey/create_user', 'ferriskey/assign_role'] },
        when: null,
      }
    ),
  ]
}

/* ----------------------------------------------------------------- servers */

const tool = (
  name: string,
  description: string,
  kind: 'read' | 'write' | 'destructive'
): DiscoveredTool => ({
  name,
  description,
  read_only: kind === 'read',
  destructive: kind === 'destructive',
})

export const SAMPLE_TOOLS: DiscoveredTool[] = [
  tool('list_items', 'List the items.', 'read'),
  tool('get_item', 'Read one item.', 'read'),
  tool('update_item', 'Change an item.', 'write'),
  tool('delete_item', 'Delete an item.', 'destructive'),
]

function serversFor(deploymentId: string): AgentServer[] {
  if (deploymentId !== FEATURED_DEPLOYMENT_ID) return []

  return [
    {
      id: 'srv_crm',
      slug: 'crm',
      name: 'CRM tools',
      url: 'https://mcp.crm.ferrislabs.example/mcp',
      enabled: true,
      mcp_url: `${MCP_URL}/crm`,
      created_at: ago(5 * DAY),
      updated_at: ago(1 * HOUR),
      discovery: {
        phase: 'Ready',
        dropped: 0,
        discovered_at: ago(1 * HOUR),
        protocol_version: '2025-06-18',
        tools: [
          tool('list_contacts', 'Search contacts.', 'read'),
          tool('get_contact', 'Read one contact.', 'read'),
          tool('add_note', 'Add a note to a contact.', 'write'),
          tool('merge_contacts', 'Merge two contacts into one.', 'write'),
          tool('delete_contact', 'Delete a contact and its history.', 'destructive'),
        ],
      },
    },
    {
      id: 'srv_tickets',
      slug: 'tickets',
      name: 'Support tickets',
      url: 'https://tickets.ferrislabs.example/mcp',
      enabled: true,
      mcp_url: `${MCP_URL}/tickets`,
      created_at: ago(2 * DAY),
      updated_at: ago(20 * MINUTE),
      discovery: {
        phase: 'Unreachable',
        tools: [],
        dropped: 0,
        message: 'The server did not answer within 10 seconds.',
        discovered_at: ago(20 * MINUTE),
      },
    },
  ]
}

/* --------------------------------------------------------------- decisions */

interface Call {
  server: string
  tool: string
  subject: string
  agent: string
  delegated: boolean
  allow: boolean
  policy?: string
  reason?: string
}

const CALLS: Call[] = [
  {
    server: 'ferriskey',
    tool: 'list_users',
    subject: 'amelie',
    agent: 'claude-desktop',
    delegated: true,
    allow: true,
    policy: 'pol_read_only',
  },
  {
    server: 'ferriskey',
    tool: 'get_user',
    subject: 'amelie',
    agent: 'claude-desktop',
    delegated: true,
    allow: true,
    policy: 'pol_read_only',
  },
  {
    server: 'ferriskey',
    tool: 'disable_user',
    subject: 'karim',
    agent: 'cursor-mcp',
    delegated: true,
    allow: false,
    policy: 'pol_no_destructive',
  },
  {
    server: 'autharie',
    tool: 'get_deployment',
    subject: 'nightly-report',
    agent: 'nightly-report',
    delegated: false,
    allow: true,
    policy: 'pol_nightly',
  },
  {
    server: 'autharie',
    tool: 'list_backups',
    subject: 'nightly-report',
    agent: 'nightly-report',
    delegated: false,
    allow: true,
    policy: 'pol_nightly',
  },
  {
    server: 'ferriskey',
    tool: 'create_user',
    subject: 'karim',
    agent: 'cursor-mcp',
    delegated: true,
    allow: false,
    reason: 'No policy permits this call.',
  },
  {
    server: 'crm',
    tool: 'list_contacts',
    subject: 'lea',
    agent: 'claude-desktop',
    delegated: true,
    allow: true,
    policy: 'pol_support_crm',
  },
  {
    server: 'ferriskey',
    tool: 'list_roles',
    subject: 'baptiste',
    agent: 'claude-desktop',
    delegated: true,
    allow: true,
    policy: 'pol_admins',
  },
  {
    server: 'crm',
    tool: 'delete_contact',
    subject: 'lea',
    agent: 'claude-desktop',
    delegated: true,
    allow: false,
    policy: 'pol_no_destructive',
  },
  {
    server: 'ferriskey',
    tool: 'list_clients',
    subject: 'n8n-onboarding',
    agent: 'n8n-onboarding',
    delegated: false,
    allow: false,
    reason: 'No policy permits this call.',
  },
  {
    server: 'autharie',
    tool: 'get_recent_logs',
    subject: 'nightly-report',
    agent: 'nightly-report',
    delegated: false,
    allow: true,
    policy: 'pol_nightly',
  },
  {
    server: 'ferriskey',
    tool: 'list_realms',
    subject: 'amelie',
    agent: 'cursor-mcp',
    delegated: true,
    allow: true,
    policy: 'pol_read_only',
  },
]

const PENDING_CALLS: Call[] = [
  {
    server: 'ferriskey',
    tool: 'list_users',
    subject: 'amelie',
    agent: 'chatgpt-connector',
    delegated: true,
    allow: false,
    reason: 'agent_pending',
  },
  {
    server: 'ferriskey',
    tool: 'list_roles',
    subject: 'baptiste',
    agent: 'chatgpt-connector',
    delegated: true,
    allow: false,
    reason: 'agent_pending',
  },
]

const BLOCKED_CALL: Call = {
  server: 'ferriskey',
  tool: 'list_users',
  subject: 'anonymous',
  agent: 'mcp-inspector-4f2a',
  delegated: false,
  allow: false,
  reason: 'agent_blocked',
}

function decisionOf(
  deploymentId: string,
  call: Call,
  index: number,
  minutesAgo: number
): AgentDecision {
  return {
    kind: 'agent_decision',
    time: ago(minutesAgo * MINUTE),
    server: call.server,
    method: 'tools/call',
    tool: `${call.server}/${call.tool}`,
    subject_type: call.delegated ? 'user' : 'service_account',
    subject_id: call.subject,
    agent: call.agent,
    delegated: call.delegated,
    decision: call.allow ? 'allow' : 'deny',
    policies: call.policy ? [`autharie:${call.policy}`] : [],
    ...(call.reason ? { reason: call.reason } : {}),
    request_id: `req_${String(9000 - index).padStart(4, '0')}`,
    deployment_id: deploymentId,
  }
}

function decisionsFor(deploymentId: string): AgentDecision[] {
  if (deploymentId !== FEATURED_DEPLOYMENT_ID) return []

  const pending = PENDING_CALLS.map((call, index) =>
    decisionOf(deploymentId, call, index, 3 + index * 7)
  )
  const blocked = decisionOf(deploymentId, BLOCKED_CALL, 90, 3 * 24 * 60 - 20)
  const regular = Array.from({ length: 36 }, (_, index) =>
    decisionOf(
      deploymentId,
      CALLS[(index * 5) % CALLS.length],
      index + 10,
      Math.round(index * 9 + index * index * 1.6) + 2
    )
  )

  return [...pending, ...regular, blocked].sort((a, b) => b.time.localeCompare(a.time))
}

export function agentsFor(deploymentId: string): AgentsFixture {
  return {
    settings: settingsFor(deploymentId),
    registry: registryFor(deploymentId),
    policies: policiesFor(deploymentId),
    servers: serversFor(deploymentId),
    decisions: decisionsFor(deploymentId),
  }
}
