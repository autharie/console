import { useParams } from '@tanstack/react-router'

import {
  useAgentClients,
  useAgentServers,
  useAgentSettings,
  useIdentityPolicies,
  useRealmName,
} from '@/api/identity.api'
import { orgPath, realmPath, type Target } from '@/lib/nav'

import { clientMatches, type ClientRow } from '../../adapters/agent-client'
import { evaluateCall, policySegments } from '../../lib/policy'
import { allToolNames, phraseLookup, toolGroups } from '../../lib/tools'
import type { PolicyEntry, SimResult, SimWhen } from '../../types'
import type { AccessNotice, SetupStep } from '../ui/agent-setup'
import { useAgentAccessActions } from './confirms'
import { useToastOnError } from './hooks'

export function policiesFor(row: Pick<ClientRow, 'id' | 'name'>, policies: readonly PolicyEntry[]) {
  return policies.map((policy) =>
    policy.match.agent !== '*' && clientMatches(row, policy.match.agent)
      ? { ...policy, match: { ...policy.match, agent: row.id } }
      : policy
  )
}

export function evaluateFor(
  row: Pick<ClientRow, 'id' | 'name'>,
  policies: readonly PolicyEntry[],
  tool: string,
  when: SimWhen = 'wk'
): SimResult {
  return evaluateCall(policiesFor(row, policies), { agent: row.id, tool, when })
}

export function useAgentsData() {
  const {
    orgId = '',
    deploymentId = '',
    realmId = '',
  } = useParams({ strict: false }) as Record<string, string | undefined>
  const settingsQuery = useAgentSettings()
  const clientQuery = useAgentClients()
  const serverQuery = useAgentServers()
  const policyQuery = useIdentityPolicies()
  const pageRealm = useRealmName().name
  const access = useAgentAccessActions(pageRealm)
  useToastOnError(settingsQuery.error)

  const settings = settingsQuery.data
  const clients = clientQuery.data?.rows ?? []
  const policies = policyQuery.data ?? []
  const groups = toolGroups(serverQuery.data ?? [])
  const phrase = phraseLookup(groups)
  const agentName = (id: string) => clients.find((row) => clientMatches(row, id))?.name ?? id
  const words = { tool: phrase, agent: agentName }
  const here = (tail: string): Target => realmPath(orgId, deploymentId, realmId, `agents/${tail}`)

  const on = Boolean(settings?.enabled && settings.organisation_mcp_enabled)
  const allows = policies.some((policy) => policy.effect === 'permit')
  const loaded =
    settings !== undefined && clientQuery.data !== undefined && policyQuery.data !== undefined
  const steps: SetupStep[] = [
    { key: 'access', done: on },
    { key: 'agent', done: clients.length > 0 },
    { key: 'policy', done: allows },
  ]
  const configured = clients.length > 0 && allows

  const notice: AccessNotice | undefined = !settings
    ? undefined
    : !settings.organisation_mcp_enabled
      ? 'organisation'
      : !settings.enabled
        ? 'off'
        : undefined

  return {
    settings,
    settingsQuery,
    clientQuery,
    serverQuery,
    policyQuery,
    clients,
    policies,
    groups,
    toolNames: allToolNames(groups),
    phrase,
    agentName,
    sentence: (policy: PolicyEntry) =>
      policy.match.agent ? policySegments(policy.effect, policy.match, words) : policy.segments,
    here,
    orgSettings: orgPath(orgId, 'settings/general'),
    realm: settings?.realm ?? pageRealm ?? '',
    access,
    turnOn: () => {
      if (settings) void access.enable(settings)
    },
    setup: loaded && !configured && steps.some((step) => !step.done) ? steps : undefined,
    notice,
  }
}

export type AgentsData = ReturnType<typeof useAgentsData>
