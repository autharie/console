import type { ReactNode } from 'react'

import { useAgentDecisions, useDeploymentRealmNames } from '@/api/identity.api'
import { Box } from '@/components/mockup'
import { openSheetByKey } from '@/components/mockup/layer'
import { Button } from '@/components/ui/button'
import { withSearch } from '@/lib/nav'

import { accessStatusLines, realmOptions } from '../../adapters/agent-access'
import { clientMatches, type ClientAction, type ClientRow } from '../../adapters/agent-client'
import { evaluateCall } from '../../lib/policy'
import { capitalize } from '../../lib/tools'
import type { SimInput } from '../../types'
import { AgentActivityPage, type OutcomeFilter } from '../ui/agent-activity-page'
import { AgentDetailPage, type ToolVerdictGroup } from '../ui/agent-detail-page'
import { AgentListPage, type AccessFilter } from '../ui/agent-list-page'
import { AgentPoliciesPage } from '../ui/agent-policies-page'
import { AgentServersPage } from '../ui/agent-servers-page'
import { AgentSettingsPage } from '../ui/agent-settings-page'
import { AccessWarning, EmptyAction, SetupChecklist } from '../ui/agent-setup'
import { evaluateFor, useAgentsData, type AgentsData } from './agents-data'
import { useAgentClientActions, useAgentServerActions } from './confirms'
import { paging, useToastOnError } from './hooks'
import { ErrorNotice, SkeletonRows } from './query-state'
import { parseAgentActivity, parseAgentList, parseAgentPolicies, parsePage } from './search'
import { useSearchState, useSheetFromUrl } from './url'

type QueryLike = { error: Error | null; isLoading: boolean; refetch: () => unknown }

function queryStatus(query: QueryLike): ReactNode | undefined {
  if (query.error) return <ErrorNotice error={query.error} retry={() => void query.refetch()} />
  if (query.isLoading) return <SkeletonRows />
  return undefined
}

function Warning({ data }: { data: AgentsData }) {
  return (
    <AccessWarning
      notice={data.notice}
      orgSettings={data.orgSettings}
      saving={data.access.saving}
      onTurnOn={data.turnOn}
    />
  )
}

function runClientAction(
  actions: ReturnType<typeof useAgentClientActions>,
  action: ClientAction,
  row: ClientRow
) {
  if (action === 'delete') actions.confirmDelete(row)
  else if (action === 'rotate') actions.rotate(row)
  else void actions[action](row)
}

const trimDot = (text: string) => text.replace(/\.$/, '')

function AgentDetail({ data, id }: { data: AgentsData; id: string }) {
  const actions = useAgentClientActions()
  const decisions = useAgentDecisions(data.policies)
  const back = data.here('clients')
  const row = data.clients.find((client) => client.id === id)
  if (!row) {
    return data.clientQuery.isLoading ? (
      <Box>
        <SkeletonRows />
      </Box>
    ) : (
      <Box>
        <EmptyAction>This agent no longer exists.</EmptyAction>
      </Box>
    )
  }
  const groups: ToolVerdictGroup[] = data.groups.map((group) => ({
    key: group.key,
    label: group.label,
    tools: group.tools.map((tool) => {
      const result = evaluateFor(row, data.policies, tool.name)
      return {
        name: tool.name,
        phrase: tool.phrase,
        allowed: result.allowed,
        denied: !result.allowed && result.by !== undefined,
        why: trimDot(result.why),
      }
    }),
  }))
  const allowedCount = groups.reduce(
    (sum, group) => sum + group.tools.filter((tool) => tool.allowed).length,
    0
  )
  const applied = data.policies
    .map((policy, index) => ({ policy, index }))
    .filter(({ policy }) => policy.match.agent === '*' || clientMatches(row, policy.match.agent))
    .map(({ policy, index }) => ({
      id: policy.id,
      effect: policy.effect,
      segments: data.sentence(policy),
      index,
    }))
  return (
    <AgentDetailPage
      row={row}
      back={back}
      top={<Warning data={data} />}
      groups={groups}
      allowedCount={allowedCount}
      total={data.toolNames.length}
      policies={applied}
      recent={(decisions.data ?? []).filter((d) => clientMatches(row, d.agent)).slice(0, 5)}
      activity={withSearch(data.here('activity'), { agent: row.id })}
      phrase={data.phrase}
      busy={actions.busyId === row.id}
      onAction={(action, target) => runClientAction(actions, action, target)}
      onNewPolicy={() => openSheetByKey(`newpolicy:${row.id}`)}
      onPolicy={(policyId) => openSheetByKey(`cedar:${policyId}`)}
    />
  )
}

export function AgentListFeature() {
  const [search, update] = useSearchState(parseAgentList)
  useSheetFromUrl(search.sheet)
  const data = useAgentsData()
  const actions = useAgentClientActions()
  useToastOnError(data.clientQuery.error)
  if (search.agent) return <AgentDetail data={data} id={search.agent} />

  const q = (search.q ?? '').toLowerCase()
  const access: AccessFilter = search.access ?? 'all'
  const counts: Record<AccessFilter, number> = {
    all: data.clients.length,
    pending: data.clients.filter((row) => row.access === 'pending').length,
    approved: data.clients.filter((row) => row.access === 'approved').length,
    blocked: data.clients.filter((row) => row.access === 'blocked').length,
  }
  const rows = data.clients.filter(
    (row) =>
      (access === 'all' || row.access === access) &&
      `${row.name} ${row.id}`.toLowerCase().includes(q)
  )
  const total = data.toolNames.length
  const status =
    queryStatus(data.clientQuery) ??
    (data.clients.length === 0 ? (
      data.setup ? (
        <></>
      ) : (
        <Box>
          <EmptyAction
            action={
              <Button variant='pri' onClick={() => update({ sheet: 'connectagent' })}>
                Connect agent
              </Button>
            }
          >
            No agent yet. Connect an AI assistant or a job to let it act on this deployment.
          </EmptyAction>
        </Box>
      )
    ) : undefined)
  return (
    <AgentListPage
      top={
        data.setup ? (
          <SetupChecklist
            steps={data.setup}
            notice={data.notice}
            realm={data.realm}
            orgSettings={data.orgSettings}
            servers={data.here('servers')}
            saving={data.access.saving}
            onTurnOn={data.turnOn}
            onConnect={() => update({ sheet: 'connectagent' })}
            onNewPolicy={() => update({ sheet: 'newpolicy' })}
          />
        ) : (
          <Warning data={data} />
        )
      }
      canConnect={data.clients.length > 0}
      pending={data.clients.filter((row) => row.access === 'pending')}
      rows={rows}
      counts={counts}
      q={search.q ?? ''}
      access={access}
      truncated={data.clientQuery.data?.truncated ?? false}
      status={status}
      busyId={actions.busyId}
      detail={(row) => withSearch(data.here('clients'), { agent: row.id })}
      allowed={(row) => {
        if (row.access !== 'approved') return '—'
        const count = data.toolNames.filter(
          (tool) => evaluateFor(row, data.policies, tool).allowed
        ).length
        return count ? `${count} of ${total}` : 'None yet'
      }}
      onQ={(value) => update({ q: value || undefined }, { replace: true })}
      onAccess={(value) =>
        update({ access: value === 'all' ? undefined : value }, { replace: true })
      }
      onAction={(action, row) => runClientAction(actions, action, row)}
      onConnect={() => update({ sheet: 'connectagent' })}
    />
  )
}

export function AgentServersFeature() {
  const [search, update] = useSearchState(parsePage)
  useSheetFromUrl(search.sheet)
  const data = useAgentsData()
  const actions = useAgentServerActions()
  useToastOnError(data.serverQuery.error)
  return (
    <AgentServersPage
      top={<Warning data={data} />}
      rows={data.serverQuery.data ?? []}
      builtinTools={data.groups[0]?.tools.length ?? 0}
      status={queryStatus(data.serverQuery)}
      busyId={actions.busyId}
      onAdd={() => update({ sheet: 'registerserver' })}
      onAction={(action, row) => {
        if (action === 'remove') actions.confirmRemove(row)
        else void actions[action](row)
      }}
    />
  )
}

export function AgentPoliciesFeature() {
  const [search, update] = useSearchState(parseAgentPolicies)
  useSheetFromUrl(search.sheet)
  const data = useAgentsData()
  useToastOnError(data.policyQuery.error)
  const page = paging(data.policies, search, update)
  const offset = (page.page - 1) * page.pageSize
  const agents = data.clients.map((row) => [row.id, row.name] as const)
  const tools = data.groups.flatMap((group) =>
    group.tools.map(
      (tool) =>
        [tool.name, tool.phrase ? `${capitalize(tool.phrase)} (${tool.name})` : tool.name] as const
    )
  )
  const sim: SimInput = {
    agent: search.agent ?? agents[0]?.[0] ?? '',
    tool: search.tool ?? tools[0]?.[0] ?? '',
    when: search.when ?? 'wk',
  }
  const row = data.clients.find((client) => client.id === sim.agent)
  const result = !sim.agent
    ? undefined
    : row
      ? evaluateFor(row, data.policies, sim.tool, sim.when)
      : evaluateCall(data.policies, sim)
  return (
    <AgentPoliciesPage
      top={<Warning data={data} />}
      lines={page.rows.map((policy, i) => ({
        id: policy.id,
        number: offset + i + 1,
        effect: policy.effect,
        segments: data.sentence(policy),
        note: policy.note,
      }))}
      status={queryStatus(data.policyQuery)}
      page={page.page}
      pageSize={page.pageSize}
      total={page.total}
      agents={agents}
      tools={tools}
      sim={sim}
      result={result}
      onPage={page.onPage}
      onPageSize={page.onPageSize}
      onSim={(patch) => {
        const next = { ...sim, ...patch }
        update(
          { agent: next.agent, tool: next.tool, when: next.when === 'we' ? 'we' : undefined },
          { replace: true }
        )
      }}
      onOpen={(id) => update({ sheet: `cedar:${id}` })}
      onNewPolicy={() => update({ sheet: 'newpolicy' })}
    />
  )
}

export function AgentActivityFeature() {
  const [search, update] = useSearchState(parseAgentActivity)
  useSheetFromUrl(search.sheet)
  const data = useAgentsData()
  const decisions = useAgentDecisions(data.policies)
  useToastOnError(decisions.error)
  const all = decisions.data ?? []
  const q = (search.q ?? '').toLowerCase()
  const outcome: OutcomeFilter = search.outcome ?? 'all'
  const selected = data.clients.find((row) => row.id === search.agent)
  const rows = all.filter(
    (d) =>
      (!search.agent || (selected ? clientMatches(selected, d.agent) : d.agent === search.agent)) &&
      (outcome === 'all' || d.tone === outcome) &&
      `${data.agentName(d.agent)} ${d.agent} ${d.tool} ${data.phrase(d.tool) ?? ''}`
        .toLowerCase()
        .includes(q)
  )
  return (
    <AgentActivityPage
      top={<Warning data={data} />}
      rows={rows}
      total={all.length}
      status={queryStatus(decisions)}
      q={search.q ?? ''}
      agent={search.agent ?? ''}
      outcome={outcome}
      agents={data.clients.map((row) => [row.id, row.name] as const)}
      agentsPage={data.here('clients')}
      agentName={data.agentName}
      phrase={data.phrase}
      onQ={(value) => update({ q: value || undefined }, { replace: true })}
      onAgent={(value) => update({ agent: value || undefined }, { replace: true })}
      onOutcome={(value) =>
        update({ outcome: value === 'all' ? undefined : value }, { replace: true })
      }
    />
  )
}

export function AgentSettingsFeature() {
  const [search] = useSearchState(parsePage)
  useSheetFromUrl(search.sheet)
  const data = useAgentsData()
  const clientActions = useAgentClientActions()
  const deploymentRealms = useDeploymentRealmNames()
  const settings = data.settings
  return (
    <AgentSettingsPage
      top={
        data.notice === 'organisation' ? (
          <Warning data={data} />
        ) : data.settingsQuery.error ? (
          <ErrorNotice
            error={data.settingsQuery.error}
            retry={() => void data.settingsQuery.refetch()}
          />
        ) : null
      }
      ready={settings !== undefined && !deploymentRealms.isLoading}
      organisationOn={settings?.organisation_mcp_enabled ?? true}
      enabled={settings?.enabled ?? false}
      realm={settings?.realm ?? ''}
      realms={realmOptions(deploymentRealms.names, settings?.realm ?? '')}
      statusLines={settings ? accessStatusLines(settings) : []}
      approvalRequired={data.clientQuery.data?.approvalRequired ?? false}
      approvalReady={data.clientQuery.data !== undefined}
      saving={data.access.saving}
      switching={clientActions.switching}
      onEnabled={(value) => {
        if (!settings) return
        if (value) void data.access.enable(settings)
        else data.access.confirmDisable(settings)
      }}
      onRealm={(realm) => void data.access.changeRealm(realm)}
      onApprovalRequired={(value) => void clientActions.setApprovalRequired(value)}
    />
  )
}
