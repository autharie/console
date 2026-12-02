import { useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query'
import { SAMPLE_TOOLS } from '@/data/deployment-extras/agents'
import { DEPLOYMENTS } from '@/data/fixtures'
import type { ServerSave } from '@/domain/agents/pages/ui/server-dialog'
import type {
  AccessState,
  AgentClient,
  AgentPolicy,
  AgentPolicyInput,
  AgentServer,
} from '@/domain/agents/types'
import { agentsDbFor } from './mock/agents.db'
import { respond } from './mock/respond'

const APPLY_MS = 1500
const SETTINGS_MS = 400

let created = 0

export const agentKeys = {
  all: (deploymentId: string) => ['agents', deploymentId] as const,
  settings: (deploymentId: string) => ['agents', deploymentId, 'settings'] as const,
  registry: (deploymentId: string) => ['agents', deploymentId, 'registry'] as const,
  policies: (deploymentId: string) => ['agents', deploymentId, 'policies'] as const,
  servers: (deploymentId: string) => ['agents', deploymentId, 'servers'] as const,
  decisions: (deploymentId: string) => ['agents', deploymentId, 'decisions'] as const,
}

const now = () => new Date().toISOString()

export function mcpUrlOf(deploymentId: string): string {
  const name = DEPLOYMENTS.find((entry) => entry.id === deploymentId)?.name ?? 'iam'
  return `https://${name}.autharie.dev/mcp`
}

const refresh = (queryClient: QueryClient, deploymentId: string) =>
  queryClient.invalidateQueries({ queryKey: agentKeys.all(deploymentId) })

export const useGetAgentSettings = (deploymentId: string) =>
  useQuery({
    queryKey: agentKeys.settings(deploymentId),
    queryFn: () => respond(agentsDbFor(deploymentId).settings),
  })

export const useGetAgentRegistry = (deploymentId: string) =>
  useQuery({
    queryKey: agentKeys.registry(deploymentId),
    queryFn: () => respond(agentsDbFor(deploymentId).registry),
  })

export const useGetAgentPolicies = (deploymentId: string) =>
  useQuery({
    queryKey: agentKeys.policies(deploymentId),
    queryFn: () => respond(agentsDbFor(deploymentId).policies),
  })

export const useGetAgentServers = (deploymentId: string) =>
  useQuery({
    queryKey: agentKeys.servers(deploymentId),
    queryFn: () => respond(agentsDbFor(deploymentId).servers),
  })

export const useGetAgentDecisions = (deploymentId: string) =>
  useQuery({
    queryKey: agentKeys.decisions(deploymentId),
    queryFn: () => respond(agentsDbFor(deploymentId).decisions),
  })

export const useSetAgentSettings = (deploymentId: string) => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (request: { enabled: boolean; realm: string }) => {
      await respond(null, SETTINGS_MS)
      const { enabled, realm } = request
      const db = agentsDbFor(deploymentId)
      db.settings = {
        ...db.settings,
        enabled,
        realm,
        status: enabled
          ? { phase: 'Applying', gateway_client_ready: false, updated_at: now() }
          : db.settings.status,
      }

      if (enabled) {
        setTimeout(() => {
          if (db.settings.enabled) {
            db.settings = {
              ...db.settings,
              mcp_url: mcpUrlOf(deploymentId),
              status: { phase: 'Ready', gateway_client_ready: true, updated_at: now() },
            }
          }
          void refresh(queryClient, deploymentId)
        }, APPLY_MS)
      }

      return respond(null, 0)
    },
    onSuccess: () => refresh(queryClient, deploymentId),
  })
}

export const useSetApprovalRequired = (deploymentId: string) => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (required: boolean) => {
      const db = agentsDbFor(deploymentId)
      db.registry = { ...db.registry, approval_required: required }
      return respond(null)
    },
    onSuccess: () => refresh(queryClient, deploymentId),
  })
}

export const useSetAccess = (deploymentId: string, delayMs = 0) => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (request: { clientId: string; access: AccessState }) => {
      if (delayMs > 0) await respond(null, delayMs)
      const db = agentsDbFor(deploymentId)
      db.registry = {
        ...db.registry,
        data: db.registry.data.map((client) =>
          client.client_id === request.clientId ? { ...client, access: request.access } : client
        ),
      }
      return respond(null, 0)
    },
    onSuccess: () => refresh(queryClient, deploymentId),
  })
}

export const useRemoveClient = (deploymentId: string, delayMs = 0) => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (clientId: string) => {
      if (delayMs > 0) await respond(null, delayMs)
      const db = agentsDbFor(deploymentId)
      db.registry = {
        ...db.registry,
        data: db.registry.data.filter((client) => client.client_id !== clientId),
      }
      return respond(null, 0)
    },
    onSuccess: () => refresh(queryClient, deploymentId),
  })
}

export const useAddClient = (deploymentId: string) => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (client: AgentClient) => {
      const db = agentsDbFor(deploymentId)
      db.registry = { ...db.registry, data: [client, ...db.registry.data] }
      return respond(null, 0)
    },
    onSuccess: () => refresh(queryClient, deploymentId),
  })
}

function settlePolicy(queryClient: QueryClient, deploymentId: string, policyId: string) {
  setTimeout(() => {
    const db = agentsDbFor(deploymentId)
    db.policies = db.policies.map((policy) =>
      policy.id === policyId && policy.enabled && policy.phase === 'Pending'
        ? { ...policy, phase: 'Applied' }
        : policy
    )
    void refresh(queryClient, deploymentId)
  }, APPLY_MS)
}

export const useSavePolicy = (deploymentId: string) => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (request: { policyId: string | null; input: AgentPolicyInput }) => {
      const { policyId, input } = request
      const id = policyId ?? `pol_new_${(created += 1)}`
      const db = agentsDbFor(deploymentId)
      const existing = db.policies.find((policy) => policy.id === id)
      const saved: AgentPolicy = {
        ...existing,
        ...input,
        id,
        phase: input.enabled ? 'Pending' : undefined,
        message: undefined,
        created_at: existing?.created_at ?? now(),
        updated_at: now(),
      }
      if (!input.rule) delete saved.rule

      db.policies = policyId
        ? db.policies.map((policy) => (policy.id === id ? saved : policy))
        : [...db.policies, saved]
      settlePolicy(queryClient, deploymentId, id)
      return respond(id, 0)
    },
    onSuccess: () => refresh(queryClient, deploymentId),
  })
}

export const useSetPolicyEnabled = (deploymentId: string) => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (request: { policyId: string; enabled: boolean }) => {
      const { policyId, enabled } = request
      const db = agentsDbFor(deploymentId)
      db.policies = db.policies.map((policy) =>
        policy.id === policyId
          ? { ...policy, enabled, phase: enabled ? 'Pending' : policy.phase, message: undefined }
          : policy
      )
      if (enabled) settlePolicy(queryClient, deploymentId, policyId)
      return respond(null, 0)
    },
    onSuccess: () => refresh(queryClient, deploymentId),
  })
}

export const useRemovePolicy = (deploymentId: string) => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (policyId: string) => {
      const db = agentsDbFor(deploymentId)
      db.policies = db.policies.filter((policy) => policy.id !== policyId)
      return respond(null, 0)
    },
    onSuccess: () => refresh(queryClient, deploymentId),
  })
}

function discover(queryClient: QueryClient, deploymentId: string, serverId: string) {
  setTimeout(() => {
    const db = agentsDbFor(deploymentId)
    db.servers = db.servers.map((server) =>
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
    )
    void refresh(queryClient, deploymentId)
  }, APPLY_MS)
}

export const useSaveServer = (deploymentId: string) => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (save: ServerSave) => {
      const db = agentsDbFor(deploymentId)

      if (save.kind === 'change') {
        db.servers = db.servers.map((server) =>
          server.id === save.id ? { ...server, ...save.input, updated_at: now() } : server
        )
        discover(queryClient, deploymentId, save.id)
        return respond(null, 0)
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
      db.servers = [...db.servers, server]
      discover(queryClient, deploymentId, id)
      return respond(null, 0)
    },
    onSuccess: () => refresh(queryClient, deploymentId),
  })
}

export const useRemoveServer = (deploymentId: string) => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (serverId: string) => {
      const db = agentsDbFor(deploymentId)
      db.servers = db.servers.filter((server) => server.id !== serverId)
      return respond(null, 0)
    },
    onSuccess: () => refresh(queryClient, deploymentId),
  })
}

export const useRefreshServer = (deploymentId: string) => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (serverId: string) => {
      discover(queryClient, deploymentId, serverId)
      return respond(null, APPLY_MS)
    },
  })
}
