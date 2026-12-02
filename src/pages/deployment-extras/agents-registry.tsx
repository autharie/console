import { useRef, useState } from 'react'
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
import type { AgentClient, AgentSettings, Registry } from '@/domain/agents/types'
import { useTickingClock } from '@/hooks/use-ticking-clock'
import { addClient, mcpUrlOf, removeClient, setAccess, setApprovalRequired } from './agents-store'

const STEP_MS = 600

let secrets = 0

/** The registry tab: approval, blocking, and the credentials of autonomous agents. */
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
  const [confirmBusy, setConfirmBusy] = useState(false)
  const [mode, setMode] = useState<AutonomousMode | null>(null)
  const [event, setEvent] = useState<FlowEvent | null>(null)
  const [busyClient, setBusyClient] = useState<string | null>(null)
  // Closing the dialog mid-flow must not let the flow reopen what was closed.
  const flow = useRef(0)

  const run = (client: AgentClient, apply: () => void) => {
    setBusyClient(client.client_id)
    setTimeout(() => {
      apply()
      setBusyClient(null)
    }, 500)
  }

  const confirm = () => {
    if (!confirming) return
    const { kind, client } = confirming
    setConfirmBusy(true)
    setTimeout(() => {
      if (kind === 'block') setAccess(deploymentId, client.client_id, 'blocked')
      else removeClient(deploymentId, client.client_id)
      setConfirmBusy(false)
      setConfirming(null)
    }, 500)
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
      addClient(deploymentId, {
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
        approvalSaving={false}
        busyClient={busyClient}
        now={new Date(now)}
        onFilter={setFilter}
        onApprovalRequired={(required) => setApprovalRequired(deploymentId, required)}
        onApprove={(client) =>
          run(client, () => setAccess(deploymentId, client.client_id, 'approved'))
        }
        onUnblock={(client) =>
          run(client, () => setAccess(deploymentId, client.client_id, 'approved'))
        }
        onBlock={(client) => setConfirming({ kind: 'block', client })}
        onDelete={(client) => setConfirming({ kind: 'delete', client })}
        onRotate={(client) => setMode({ kind: 'rotate', client })}
        onNewAutonomous={() => setMode({ kind: 'create' })}
      />

      <ConfirmAgentDialog
        action={confirming}
        isBusy={confirmBusy}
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
