import { agentsFor, SAMPLE_TOOLS, type AgentsFixture } from '@/data/deployment-extras/agents'
import { DEPLOYMENTS } from '@/data/fixtures'
import type { ServerSave } from '@/domain/agents/pages/ui/server-dialog'
import type {
  AccessState,
  AgentClient,
  AgentPolicy,
  AgentPolicyInput,
  AgentServer,
} from '@/domain/agents/types'
import { keyedStore } from './store'

export const agentsStore = keyedStore<AgentsFixture>(agentsFor)

const now = () => new Date().toISOString()

/** How long the data plane takes to apply a policy or answer a tool discovery. */
const APPLY_MS = 1500

let created = 0

function edit(deploymentId: string, change: (current: AgentsFixture) => AgentsFixture) {
  agentsStore(deploymentId).update(change)
}

export function mcpUrlOf(deploymentId: string): string {
  const name = DEPLOYMENTS.find((entry) => entry.id === deploymentId)?.name ?? 'iam'
  return `https://${name}.autharie.dev/mcp`
}

/* ---------------------------------------------------------------- settings */

export function setAgentSettings(deploymentId: string, enabled: boolean, realm: string) {
  edit(deploymentId, (current) => ({
    ...current,
    settings: {
      ...current.settings,
      enabled,
      realm,
      status: enabled
        ? { phase: 'Applying', gateway_client_ready: false, updated_at: now() }
        : current.settings.status,
    },
  }))

  if (!enabled) return
  setTimeout(() => {
    edit(deploymentId, (current) =>
      current.settings.enabled
        ? {
            ...current,
            settings: {
              ...current.settings,
              mcp_url: mcpUrlOf(deploymentId),
              status: { phase: 'Ready', gateway_client_ready: true, updated_at: now() },
            },
          }
        : current
    )
  }, APPLY_MS)
}

/* ---------------------------------------------------------------- registry */

export function setApprovalRequired(deploymentId: string, required: boolean) {
  edit(deploymentId, (current) => ({
    ...current,
    registry: { ...current.registry, approval_required: required },
  }))
}

export function setAccess(deploymentId: string, clientId: string, access: AccessState) {
  edit(deploymentId, (current) => ({
    ...current,
    registry: {
      ...current.registry,
      data: current.registry.data.map((client) =>
        client.client_id === clientId ? { ...client, access } : client
      ),
    },
  }))
}

export function removeClient(deploymentId: string, clientId: string) {
  edit(deploymentId, (current) => ({
    ...current,
    registry: {
      ...current.registry,
      data: current.registry.data.filter((client) => client.client_id !== clientId),
    },
  }))
}

export function addClient(deploymentId: string, client: AgentClient) {
  edit(deploymentId, (current) => ({
    ...current,
    registry: { ...current.registry, data: [client, ...current.registry.data] },
  }))
}

/* ---------------------------------------------------------------- policies */

function settlePolicy(deploymentId: string, policyId: string) {
  setTimeout(() => {
    edit(deploymentId, (current) => ({
      ...current,
      policies: current.policies.map((policy) =>
        policy.id === policyId && policy.enabled && policy.phase === 'Pending'
          ? { ...policy, phase: 'Applied' }
          : policy
      ),
    }))
  }, APPLY_MS)
}

export function savePolicy(deploymentId: string, policyId: string | null, input: AgentPolicyInput) {
  const id = policyId ?? `pol_new_${(created += 1)}`

  edit(deploymentId, (current) => {
    const saved: AgentPolicy = {
      ...current.policies.find((policy) => policy.id === id),
      ...input,
      id,
      phase: input.enabled ? 'Pending' : undefined,
      message: undefined,
      created_at: current.policies.find((policy) => policy.id === id)?.created_at ?? now(),
      updated_at: now(),
    }
    // A rule that was edited as Cedar is no longer a rule.
    if (!input.rule) delete saved.rule

    return {
      ...current,
      policies: policyId
        ? current.policies.map((policy) => (policy.id === id ? saved : policy))
        : [...current.policies, saved],
    }
  })
  settlePolicy(deploymentId, id)

  return id
}

export function setPolicyEnabled(deploymentId: string, policyId: string, enabled: boolean) {
  edit(deploymentId, (current) => ({
    ...current,
    policies: current.policies.map((policy) =>
      policy.id === policyId
        ? { ...policy, enabled, phase: enabled ? 'Pending' : policy.phase, message: undefined }
        : policy
    ),
  }))
  if (enabled) settlePolicy(deploymentId, policyId)
}

export function removePolicy(deploymentId: string, policyId: string) {
  edit(deploymentId, (current) => ({
    ...current,
    policies: current.policies.filter((policy) => policy.id !== policyId),
  }))
}

/* ----------------------------------------------------------------- servers */

function discover(deploymentId: string, serverId: string) {
  setTimeout(() => {
    edit(deploymentId, (current) => ({
      ...current,
      servers: current.servers.map((server) =>
        server.id === serverId && server.enabled
          ? {
              ...server,
              discovery: {
                phase: 'Ready',
                tools: SAMPLE_TOOLS,
                dropped: 0,
                discovered_at: now(),
                protocol_version: '2025-06-18',
              },
            }
          : server
      ),
    }))
  }, APPLY_MS)
}

export function saveServer(deploymentId: string, save: ServerSave) {
  if (save.kind === 'change') {
    edit(deploymentId, (current) => ({
      ...current,
      servers: current.servers.map((server) =>
        server.id === save.id ? { ...server, ...save.input, updated_at: now() } : server
      ),
    }))
    discover(deploymentId, save.id)
    return
  }

  const id = `srv_new_${(created += 1)}`
  const server: AgentServer = {
    id,
    slug: save.input.slug,
    name: save.input.name,
    url: save.input.url,
    enabled: save.input.enabled ?? true,
    mcp_url: `${mcpUrlOf(deploymentId)}/${save.input.slug}`,
    created_at: now(),
    updated_at: now(),
  }
  edit(deploymentId, (current) => ({ ...current, servers: [...current.servers, server] }))
  discover(deploymentId, id)
}

export function removeServer(deploymentId: string, serverId: string) {
  edit(deploymentId, (current) => ({
    ...current,
    servers: current.servers.filter((server) => server.id !== serverId),
  }))
}

export function refreshServer(deploymentId: string, serverId: string) {
  discover(deploymentId, serverId)
}
