import { useMemo, useState } from 'react'
import { useNavigate } from '@tanstack/react-router'
import {
  useGetAgentDecisions,
  useGetAgentPolicies,
  useGetAgentRegistry,
  useGetAgentServers,
  useGetAgentSettings,
  useRefreshServer,
  useRemovePolicy,
  useRemoveServer,
  useSavePolicy,
  useSaveServer,
  useSetAccess,
  useSetAgentSettings,
  useSetPolicyEnabled,
} from '@/api/agent.api'
import { AGENT_REALMS } from '@/data/deployment-extras/agents'
import { useDeploymentId } from '@/domain/deployments/hooks/use-deployment-id'
import { useOrganisationPath } from '@/domain/organisations/hooks/use-organisation-path'
import { emptyFilters, RANGES, type DecisionFilters } from '../../decisions'
import { CatalogueContext } from '../ui/catalogue-context'
import { DeletePolicyDialog } from '../ui/delete-policy-dialog'
import { PageAgents } from '../ui/page-agents'
import { KnownAgentsContext } from '../ui/policy-canvas/known-agents'
import { PolicyCanvas } from '../ui/policy-canvas/policy-canvas'
import { PolicySheet } from '../ui/policy-sheet'
import { RemoveServerDialog } from '../ui/remove-server-dialog'
import { ServerDialog } from '../ui/server-dialog'
import type { PolicyTemplateDraft } from '../../policy-templates'
import { knownAgents, pendingCount } from '../../registry'
import { policiesReferring } from '../../server-status'
import { catalogueOf } from '../../tool-catalogue'
import type { AgentDecision, AgentPolicy, AgentServer } from '../../types'
import { AgentsRegistry } from './agents-registry'

const NO_POLICIES: AgentPolicy[] = []
const NO_SERVERS: AgentServer[] = []
const NO_DECISIONS: AgentDecision[] = []

type Editing = { policy: AgentPolicy | null; initial?: PolicyTemplateDraft } | null
type EditingServer = { server: AgentServer | null } | null

export default function PageAgentsFeature() {
  const deploymentId = useDeploymentId()
  const navigate = useNavigate()
  const organisationPath = useOrganisationPath()
  const settingsQuery = useGetAgentSettings(deploymentId)
  const registryQuery = useGetAgentRegistry(deploymentId)
  const policiesQuery = useGetAgentPolicies(deploymentId)
  const serversQuery = useGetAgentServers(deploymentId)
  const decisionsQuery = useGetAgentDecisions(deploymentId)
  const saveSettings = useSetAgentSettings(deploymentId)
  const access = useSetAccess(deploymentId)
  const savePolicy = useSavePolicy(deploymentId)
  const removePolicy = useRemovePolicy(deploymentId)
  const togglePolicy = useSetPolicyEnabled(deploymentId)
  const saveServer = useSaveServer(deploymentId)
  const removeServer = useRemoveServer(deploymentId)
  const refreshServer = useRefreshServer(deploymentId)

  const settings = settingsQuery.data
  const registry = registryQuery.data
  const policies = policiesQuery.data ?? NO_POLICIES
  const servers = serversQuery.data ?? NO_SERVERS
  const decisions = decisionsQuery.data ?? NO_DECISIONS

  const [filters, setFilters] = useState<DecisionFilters>(emptyFilters)
  const [realmDraft, setRealmDraft] = useState<string | null>(null)
  const [editing, setEditing] = useState<Editing>(null)
  const [deleting, setDeleting] = useState<AgentPolicy | null>(null)
  const [editingServer, setEditingServer] = useState<EditingServer>(null)
  const [removingServer, setRemovingServer] = useState<AgentServer | null>(null)

  const realm = realmDraft ?? settings?.realm ?? ''
  const catalogue = useMemo(() => catalogueOf(servers), [servers])

  const shown = useMemo(() => {
    const span = RANGES.find((range) => range.id === filters.range)?.ms ?? RANGES[1].ms
    const since = Date.now() - span
    const matches = (value: string | undefined, needle: string) =>
      needle.trim() === '' || (value ?? '').toLowerCase().includes(needle.trim().toLowerCase())

    return decisions.filter(
      (entry) =>
        Date.parse(entry.time) >= since &&
        (filters.decision === 'all' || entry.decision === filters.decision) &&
        matches(entry.tool, filters.tool) &&
        matches(entry.subject_id, filters.subject) &&
        matches(entry.agent, filters.agent)
    )
  }, [decisions, filters])

  const apply = (enabled: boolean) => {
    saveSettings.mutate({ enabled, realm: realm.trim() }, { onSuccess: () => setRealmDraft(null) })
  }

  return (
    <CatalogueContext.Provider value={catalogue}>
      <PageAgents
        settings={settings}
        isLoading={settingsQuery.isLoading}
        realms={AGENT_REALMS}
        realm={realm}
        canManage
        isSaving={saveSettings.isPending}
        policies={policies}
        policiesLoading={policiesQuery.isLoading}
        busyPolicyId={null}
        decisions={shown}
        decisionsLoading={decisionsQuery.isLoading}
        filters={filters}
        onFilters={setFilters}
        onRealmChange={setRealmDraft}
        onToggle={apply}
        onSaveRealm={() => apply(settings?.enabled ?? false)}
        onOpenOrganisationSettings={() => void navigate({ to: organisationPath('/settings') })}
        pendingAgents={pendingCount(registry?.data ?? [])}
        onApproveAgent={(clientId) => access.mutate({ clientId, access: 'approved' })}
        registry={
          settings && registry ? (
            <AgentsRegistry deploymentId={deploymentId} settings={settings} registry={registry} />
          ) : undefined
        }
        servers={servers}
        serversLoading={serversQuery.isLoading}
        busyServerId={refreshServer.isPending ? refreshServer.variables : null}
        onAddServer={() => setEditingServer({ server: null })}
        onEditServer={(server) => setEditingServer({ server })}
        onRemoveServer={setRemovingServer}
        onRefreshServer={(server) => {
          refreshServer.mutate(server.id)
        }}
        accessMap={
          <KnownAgentsContext.Provider value={knownAgents(registry?.data ?? [])}>
            <PolicyCanvas
              policies={policies}
              canManage
              publisher={{
                create: async (input) => ({
                  id: await savePolicy.mutateAsync({ policyId: null, input }),
                }),
                update: async (id, input) => {
                  await savePolicy.mutateAsync({ policyId: id, input })
                  return id
                },
                remove: async (id) => {
                  await removePolicy.mutateAsync(id)
                },
              }}
              onOpenAdvanced={(policy) => setEditing({ policy })}
            />
          </KnownAgentsContext.Provider>
        }
        onCreatePolicy={(initial) => setEditing({ policy: null, initial })}
        onEditPolicy={(policy) => setEditing({ policy })}
        onDeletePolicy={setDeleting}
        onTogglePolicy={(policy, enabled) => togglePolicy.mutate({ policyId: policy.id, enabled })}
      />

      <PolicySheet
        open={editing !== null}
        policy={editing?.policy ?? null}
        initial={editing?.initial}
        others={policies}
        isSaving={false}
        onClose={() => setEditing(null)}
        onSave={(input) => {
          savePolicy.mutate({ policyId: editing?.policy?.id ?? null, input })
          setEditing(null)
        }}
      />

      <DeletePolicyDialog
        policy={deleting}
        isDeleting={false}
        onCancel={() => setDeleting(null)}
        onConfirm={() => {
          if (deleting) removePolicy.mutate(deleting.id)
          setDeleting(null)
        }}
      />

      <ServerDialog
        open={editingServer !== null}
        server={editingServer?.server ?? null}
        taken={servers.map((server) => server.slug)}
        isSaving={false}
        onClose={() => setEditingServer(null)}
        onSave={(save) => {
          saveServer.mutate(save)
          setEditingServer(null)
        }}
      />

      <RemoveServerDialog
        server={removingServer}
        referring={removingServer ? policiesReferring(policies, removingServer.slug) : []}
        isRemoving={false}
        onCancel={() => setRemovingServer(null)}
        onConfirm={() => {
          if (removingServer) removeServer.mutate(removingServer.id)
          setRemovingServer(null)
        }}
      />
    </CatalogueContext.Provider>
  )
}
