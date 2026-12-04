import {
  useAgentClients,
  useAgentSettings,
  useDeploymentRealmNames,
  useRealmName,
  useAgentDecisions,
  useAgentServers,
  useIdentityPolicies,
} from '@/api/identity.api'
import { useParams } from '@tanstack/react-router'

import { EmptyState } from '@/components/mockup'
import { orgPath } from '@/lib/nav'

import { accessStatusLines, realmOptions } from '../../adapters/agent-access'
import { evaluateCall } from '../../lib/policy'
import type { SimInput } from '../../types'
import { AgentsPage } from '../ui/agents-page'
import { useAgentAccessActions, useAgentClientActions, useAgentServerActions } from './confirms'
import { paging, useToastOnError } from './hooks'
import { ErrorNotice, SkeletonRows } from './query-state'
import { parseAgents } from './search'
import { useSearchState, useSheetFromUrl } from './url'

export function AgentsFeature() {
  const [search, update] = useSearchState(parseAgents)
  useSheetFromUrl(search.sheet)
  const policyQuery = useIdentityPolicies()
  const policies = policyQuery.data ?? []
  const decisionQuery = useAgentDecisions(policies)
  const settingsQuery = useAgentSettings()
  const settings = settingsQuery.data
  const { orgId = '' } = useParams({ strict: false }) as { orgId?: string }
  const pageRealm = useRealmName().name
  const deploymentRealms = useDeploymentRealmNames()
  const accessActions = useAgentAccessActions(pageRealm)
  const clientQuery = useAgentClients()
  const clientActions = useAgentClientActions()
  const serverQuery = useAgentServers()
  const serverActions = useAgentServerActions()
  useToastOnError(policyQuery.error)
  useToastOnError(settingsQuery.error)
  useToastOnError(clientQuery.error)
  useToastOnError(serverQuery.error)
  useToastOnError(decisionQuery.error)
  const page = paging(policies, search, update)
  const sim: SimInput = {
    agent: search.agent ?? 'support-bot',
    tool: search.tool ?? 'users.reset_password',
    when: search.when ?? 'wk',
  }
  return (
    <AgentsPage
      policies={page.rows}
      offset={(page.page - 1) * page.pageSize}
      total={page.total}
      page={page.page}
      pageSize={page.pageSize}
      policiesStatus={
        policyQuery.error ? (
          <ErrorNotice error={policyQuery.error} retry={() => void policyQuery.refetch()} />
        ) : policyQuery.isLoading ? (
          <SkeletonRows />
        ) : policies.length === 0 ? (
          <EmptyState>No policy yet. Every call is denied until a policy permits it.</EmptyState>
        ) : undefined
      }
      access={{
        ready: settings !== undefined && !deploymentRealms.isLoading,
        enabled: settings?.enabled ?? false,
        realm: settings?.realm ?? '',
        realms: realmOptions(deploymentRealms.names, settings?.realm ?? ''),
        lines: settings ? accessStatusLines(settings) : [],
        mcpEnabled: settings?.organisation_mcp_enabled ?? true,
        settingsTarget: orgPath(orgId, 'settings/general'),
        saving: accessActions.saving,
        onEnabled: (value) => {
          if (!settings) return
          if (value) void accessActions.enable(settings)
          else accessActions.confirmDisable(settings)
        },
        onRealm: (realm) => void accessActions.changeRealm(realm),
      }}
      clients={{
        rows: clientQuery.data?.rows ?? [],
        approvalRequired: clientQuery.data?.approvalRequired ?? false,
        truncated: clientQuery.data?.truncated ?? false,
        busyId: clientActions.busyId,
        switching: clientActions.switching,
        ready: clientQuery.data !== undefined,
        onApprovalRequired: (value) => void clientActions.setApprovalRequired(value),
        onAction: (action, row) => {
          if (action === 'delete') clientActions.confirmDelete(row)
          else if (action === 'rotate') clientActions.rotate(row)
          else void clientActions[action](row)
        },
        status: clientQuery.error ? (
          <ErrorNotice error={clientQuery.error} retry={() => void clientQuery.refetch()} />
        ) : clientQuery.isLoading ? (
          <SkeletonRows />
        ) : clientQuery.data?.rows.length === 0 ? (
          <EmptyState>No agent has connected yet.</EmptyState>
        ) : undefined,
      }}
      servers={{
        rows: serverQuery.data ?? [],
        busyId: serverActions.busyId,
        onRegister: () => update({ sheet: 'registerserver' }),
        onAction: (action, row) => {
          if (action === 'remove') serverActions.confirmRemove(row)
          else void serverActions[action](row)
        },
        status: serverQuery.error ? (
          <ErrorNotice error={serverQuery.error} retry={() => void serverQuery.refetch()} />
        ) : serverQuery.isLoading ? (
          <SkeletonRows />
        ) : serverQuery.data?.length === 0 ? (
          <EmptyState>No MCP server registered yet.</EmptyState>
        ) : undefined,
      }}
      decisions={decisionQuery.data}
      decisionsStatus={
        decisionQuery.error ? (
          <ErrorNotice error={decisionQuery.error} retry={() => void decisionQuery.refetch()} />
        ) : decisionQuery.isLoading ? (
          <SkeletonRows rows={3} />
        ) : decisionQuery.data?.length === 0 ? (
          <EmptyState>No decision recorded yet.</EmptyState>
        ) : undefined
      }
      sim={sim}
      result={evaluateCall(policies, sim)}
      onPage={page.onPage}
      onPageSize={page.onPageSize}
      onSim={(patch) =>
        update(
          {
            agent:
              (patch.agent ?? sim.agent) === 'support-bot' ? undefined : (patch.agent ?? sim.agent),
            tool:
              (patch.tool ?? sim.tool) === 'users.reset_password'
                ? undefined
                : (patch.tool ?? sim.tool),
            when: (patch.when ?? sim.when) === 'wk' ? undefined : 'we',
          },
          { replace: true }
        )
      }
      onCedar={(p) => update({ sheet: `cedar:${p.id}` })}
      onConnect={() => update({ sheet: 'connectagent' })}
      onNewPolicy={() => update({ sheet: 'newpolicy' })}
    />
  )
}
