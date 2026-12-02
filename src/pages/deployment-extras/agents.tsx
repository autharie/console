import { useMemo, useState } from 'react'
import { useNavigate } from '@tanstack/react-router'
import { AGENT_REALMS } from '@/data/deployment-extras/agents'
import { useOrganisationPath } from '@/domain/organisations/hooks/use-organisation-path'
import { emptyFilters, RANGES, type DecisionFilters } from '@/domain/agents/decisions'
import { CatalogueContext } from '@/domain/agents/pages/ui/catalogue-context'
import { DeletePolicyDialog } from '@/domain/agents/pages/ui/delete-policy-dialog'
import { PageAgents } from '@/domain/agents/pages/ui/page-agents'
import { KnownAgentsContext } from '@/domain/agents/pages/ui/policy-canvas/known-agents'
import { PolicyCanvas } from '@/domain/agents/pages/ui/policy-canvas/policy-canvas'
import { PolicySheet } from '@/domain/agents/pages/ui/policy-sheet'
import { RemoveServerDialog } from '@/domain/agents/pages/ui/remove-server-dialog'
import { ServerDialog } from '@/domain/agents/pages/ui/server-dialog'
import type { PolicyTemplateDraft } from '@/domain/agents/policy-templates'
import { knownAgents, pendingCount } from '@/domain/agents/registry'
import { policiesReferring } from '@/domain/agents/server-status'
import { catalogueOf } from '@/domain/agents/tool-catalogue'
import type { AgentPolicy, AgentServer } from '@/domain/agents/types'
import { AgentsRegistry } from './agents-registry'
import {
  agentsStore,
  refreshServer,
  removePolicy,
  removeServer,
  savePolicy,
  saveServer,
  setAccess,
  setAgentSettings,
  setPolicyEnabled,
} from './agents-store'
import { useDeploymentId, useStore } from './store'

type Editing = { policy: AgentPolicy | null; initial?: PolicyTemplateDraft } | null
type EditingServer = { server: AgentServer | null } | null

export function AgentsPage() {
  const deploymentId = useDeploymentId()
  const navigate = useNavigate()
  const organisationPath = useOrganisationPath()
  const { settings, registry, policies, servers, decisions } = useStore(agentsStore(deploymentId))

  const [filters, setFilters] = useState<DecisionFilters>(emptyFilters)
  const [realmDraft, setRealmDraft] = useState<string | null>(null)
  const [editing, setEditing] = useState<Editing>(null)
  const [deleting, setDeleting] = useState<AgentPolicy | null>(null)
  const [editingServer, setEditingServer] = useState<EditingServer>(null)
  const [removingServer, setRemovingServer] = useState<AgentServer | null>(null)
  const [busyServer, setBusyServer] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  const realm = realmDraft ?? settings.realm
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
    setSaving(true)
    setTimeout(() => {
      setAgentSettings(deploymentId, enabled, realm.trim())
      setRealmDraft(null)
      setSaving(false)
    }, 400)
  }

  return (
    <CatalogueContext.Provider value={catalogue}>
      <PageAgents
        settings={settings}
        isLoading={false}
        realms={AGENT_REALMS}
        realm={realm}
        canManage
        isSaving={saving}
        policies={policies}
        policiesLoading={false}
        busyPolicyId={null}
        decisions={shown}
        decisionsLoading={false}
        filters={filters}
        onFilters={setFilters}
        onRealmChange={setRealmDraft}
        onToggle={apply}
        onSaveRealm={() => apply(settings.enabled)}
        onOpenOrganisationSettings={() => void navigate({ to: organisationPath('/settings') })}
        pendingAgents={pendingCount(registry.data)}
        onApproveAgent={(clientId) => setAccess(deploymentId, clientId, 'approved')}
        registry={
          <AgentsRegistry deploymentId={deploymentId} settings={settings} registry={registry} />
        }
        servers={servers}
        serversLoading={false}
        busyServerId={busyServer}
        onAddServer={() => setEditingServer({ server: null })}
        onEditServer={(server) => setEditingServer({ server })}
        onRemoveServer={setRemovingServer}
        onRefreshServer={(server) => {
          setBusyServer(server.id)
          refreshServer(deploymentId, server.id)
          setTimeout(() => setBusyServer(null), 1500)
        }}
        accessMap={
          <KnownAgentsContext.Provider value={knownAgents(registry.data)}>
            <PolicyCanvas
              policies={policies}
              canManage
              publisher={{
                create: async (input) => ({ id: savePolicy(deploymentId, null, input) }),
                update: async (id, input) => savePolicy(deploymentId, id, input),
                remove: async (id) => removePolicy(deploymentId, id),
              }}
              onOpenAdvanced={(policy) => setEditing({ policy })}
            />
          </KnownAgentsContext.Provider>
        }
        onCreatePolicy={(initial) => setEditing({ policy: null, initial })}
        onEditPolicy={(policy) => setEditing({ policy })}
        onDeletePolicy={setDeleting}
        onTogglePolicy={(policy, enabled) => setPolicyEnabled(deploymentId, policy.id, enabled)}
      />

      <PolicySheet
        open={editing !== null}
        policy={editing?.policy ?? null}
        initial={editing?.initial}
        others={policies}
        isSaving={false}
        onClose={() => setEditing(null)}
        onSave={(input) => {
          savePolicy(deploymentId, editing?.policy?.id ?? null, input)
          setEditing(null)
        }}
      />

      <DeletePolicyDialog
        policy={deleting}
        isDeleting={false}
        onCancel={() => setDeleting(null)}
        onConfirm={() => {
          if (deleting) removePolicy(deploymentId, deleting.id)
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
          saveServer(deploymentId, save)
          setEditingServer(null)
        }}
      />

      <RemoveServerDialog
        server={removingServer}
        referring={removingServer ? policiesReferring(policies, removingServer.slug) : []}
        isRemoving={false}
        onCancel={() => setRemovingServer(null)}
        onConfirm={() => {
          if (removingServer) removeServer(deploymentId, removingServer.id)
          setRemovingServer(null)
        }}
      />
    </CatalogueContext.Provider>
  )
}
