import { useRef, useState } from 'react'
import {
  mcpUrlOf,
  useAddClient,
  useRemoveClient,
  useSetAccess,
  useSetApprovalRequired,
} from '@/api/agent.api'
import { fakeSecret } from '@/data/deployment-extras/secrets'
import type { AgentAction } from '@/domain/agents/agent-actions'
import type { FlowEvent, Revealed } from '@/domain/agents/credential-flow'
import { AgentRegistry } from '@/domain/agents/pages/ui/agent-registry'
import {
  AutonomousAgentDialog,
  type AutonomousMode,
} from '@/domain/agents/pages/ui/autonomous-agent-dialog'
import { ConfirmAgentDialog } from '@/domain/agents/pages/ui/confirm-agent-dialog'
import type { RegistryFilter } from '@/domain/agents/registry'
import type { AgentSettings, Registry } from '@/domain/agents/types'
import { useTickingClock } from '@/hooks/use-ticking-clock'

const STEP_MS = 600

let secrets = 0

export function AgentsRegistry({
  deploymentId,
  settings,
  registry,
}: {
  deploymentId: string
  settings: AgentSettings
  registry: Registry
}) {
  const now = useTickingClock(30_000)
  const [filter, setFilter] = useState<RegistryFilter>('all')
  const [confirming, setConfirming] = useState<AgentAction | null>(null)
  const [mode, setMode] = useState<AutonomousMode | null>(null)
  const [event, setEvent] = useState<FlowEvent | null>(null)
  const flow = useRef(0)

  const approval = useSetApprovalRequired(deploymentId)
  const grant = useSetAccess(deploymentId, 500)
  const block = useSetAccess(deploymentId, 500)
  const remove = useRemoveClient(deploymentId, 500)
  const add = useAddClient(deploymentId)

  const busyClient = grant.isPending ? grant.variables.clientId : null

  const confirm = () => {
    if (!confirming) return
    const { kind, client } = confirming
    const options = { onSuccess: () => setConfirming(null) }
    if (kind === 'block') block.mutate({ clientId: client.client_id, access: 'blocked' }, options)
    else remove.mutate(client.client_id, options)
  }

  const startFlow = (reveal: () => Revealed) => {
    flow.current += 1
    const current = flow.current
    const phases: FlowEvent[] = [
      { phase: 'generating' },
      { phase: 'requesting' },
      { phase: 'waiting' },
    ]

    phases.forEach((phase, index) => {
      setTimeout(() => flow.current === current && setEvent(phase), index * STEP_MS)
    })
    setTimeout(
      () => flow.current === current && setEvent({ phase: 'ready', revealed: reveal() }),
      phases.length * STEP_MS + 300
    )
  }

  const credentials = (clientId: string): Revealed => {
    secrets += 1
    return {
      clientId,
      secret: fakeSecret('', `${deploymentId}:${clientId}:${secrets}`),
      tokenUrl: `${mcpUrlOf(deploymentId).replace('/mcp', '')}/realms/${settings.realm}/protocol/openid-connect/token`,
      audience: mcpUrlOf(deploymentId),
    }
  }

  const close = () => {
    flow.current += 1
    setEvent(null)
    setMode(null)
  }

  const create = (name: string) => {
    const base =
      name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '') || 'agent'
    const clientId = registry.data.some((client) => client.client_id === base)
      ? `${base}-${registry.data.length + 1}`
      : base

    startFlow(() => {
      add.mutate({
        client_id: clientId,
        name,
        source: 'autharie',
        kind: 'autonomous',
        access: 'approved',
        created_at: new Date().toISOString(),
      })
      return credentials(clientId)
    })
  }

  return (
    <>
      <AgentRegistry
        registry={registry}
        isLoading={false}
        canManage
        filter={filter}
        approvalSaving={approval.isPending}
        busyClient={busyClient}
        now={new Date(now)}
        onFilter={setFilter}
        onApprovalRequired={(required) => approval.mutate(required)}
        onApprove={(client) => grant.mutate({ clientId: client.client_id, access: 'approved' })}
        onUnblock={(client) => grant.mutate({ clientId: client.client_id, access: 'approved' })}
        onBlock={(client) => setConfirming({ kind: 'block', client })}
        onDelete={(client) => setConfirming({ kind: 'delete', client })}
        onRotate={(client) => setMode({ kind: 'rotate', client })}
        onNewAutonomous={() => setMode({ kind: 'create' })}
      />

      <ConfirmAgentDialog
        action={confirming}
        isBusy={block.isPending || remove.isPending}
        onConfirm={confirm}
        onCancel={() => setConfirming(null)}
      />

      <AutonomousAgentDialog
        mode={mode}
        event={event}
        onCreate={create}
        onRotate={() => {
          if (mode?.kind === 'rotate') {
            const clientId = mode.client.client_id
            startFlow(() => credentials(clientId))
          }
        }}
        onClose={close}
      />
    </>
  )
}
