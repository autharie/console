import type { Schemas } from '@/api/api.client'
import {
  type AgentClientCommand,
  useAgentClientAction,
  useDeletePolicy,
  useDeleteEndpoint,
  useDiscoverAgentServer,
  usePutAgents,
  useRemoveAgentServer,
  useReplayDeliveries,
  useReplayDelivery,
  useRevealEndpointSecret,
  useRotateEndpointSecret,
  useSetAgentApproval,
  useWatchRetry,
} from '@/api/identity.api'
import { Callout } from '@/components/mockup'
import { closeLayer, confirmDialog, openSheetByKey, toast } from '@/components/mockup/layer'

import { accessChange } from '../../adapters/agent-access'
import type { ClientRow } from '../../adapters/agent-client'
import type { ServerRow } from '../../adapters/agent-server'
import { messageOf } from '../../lib/errors'
import {
  deliveryDate,
  deliveryLabel,
  endpointName,
  summarizeRetryRequests,
} from '../../lib/webhooks'
import type { ApiEndpoint, Delivery, PolicyEntry } from '../../types'
import { Mono } from '../ui/form'
import { secretNotice } from './sheets/secret-notice'

export function usePolicyActions(index: (id: string) => number) {
  const remove = useDeletePolicy()
  return {
    confirmDelete(policy: PolicyEntry) {
      confirmDialog({
        title: `Delete policy #${index(policy.id) + 1}?`,
        body:
          policy.effect === 'permit'
            ? 'Calls it allowed are denied from now on.'
            : 'Calls it blocked may be allowed again by a permit policy.',
        confirmLabel: 'Delete policy',
        danger: true,
        onConfirm: async () => {
          try {
            await remove.mutateAsync({ id: policy.id })
            closeLayer()
            toast('Policy deleted')
          } catch (error) {
            toast(messageOf(error))
          }
        },
      })
    },
  }
}

const CLIENT_DONE: Record<AgentClientCommand, string> = {
  approve: 'approved',
  block: 'blocked',
  unblock: 'unblocked',
  delete: 'deleted',
}

export function useAgentClientActions() {
  const action = useAgentClientAction()
  const access = useSetAgentApproval()

  async function run(row: ClientRow, command: AgentClientCommand) {
    try {
      await action.mutateAsync({ clientId: row.id, command })
      toast(`${row.name} ${CLIENT_DONE[command]}`)
    } catch (error) {
      toast(messageOf(error))
    }
  }

  return {
    busyId: action.isPending ? action.variables?.clientId : undefined,
    switching: access.isPending,
    approve: (row: ClientRow) => run(row, 'approve'),
    block: (row: ClientRow) => run(row, 'block'),
    unblock: (row: ClientRow) => run(row, 'unblock'),
    rotate: (row: ClientRow) => openSheetByKey(`rotateagent:${row.id}`),
    confirmDelete(row: ClientRow) {
      confirmDialog({
        title: `Delete ${row.name}?`,
        body: 'It loses access to this deployment and its credentials stop working. An agent that registers again must be approved again.',
        confirmLabel: 'Delete agent',
        danger: true,
        onConfirm: async () => {
          await run(row, 'delete')
          closeLayer()
        },
      })
    },
    async setApprovalRequired(approvalRequired: boolean) {
      try {
        await access.mutateAsync({ approvalRequired })
        toast(
          approvalRequired ? 'New agents now wait for approval' : 'New agents are approved at once'
        )
      } catch (error) {
        toast(messageOf(error))
      }
    },
  }
}

export function useAgentAccessActions(pageRealm: string | undefined) {
  const put = usePutAgents()

  async function send(request: Schemas.PutAgentsRequest, done: string) {
    try {
      await put.mutateAsync(request)
      toast(done)
    } catch (error) {
      toast(messageOf(error))
    }
  }

  return {
    saving: put.isPending,
    enable: (view: Schemas.AgentsView) =>
      send(accessChange(view, true, pageRealm), 'Agents can now connect'),
    changeRealm: (realm: string) =>
      send(
        accessChange({ realm }, true, pageRealm),
        `People now sign in through the ${realm} realm`
      ),
    confirmDisable(view: Schemas.AgentsView) {
      confirmDialog({
        title: 'Turn off agent access?',
        body: 'Every agent is disconnected and every call is refused. Agents, servers and policies are kept.',
        confirmLabel: 'Turn off',
        danger: true,
        onConfirm: async () => {
          await send(accessChange(view, false, pageRealm), 'Agent access turned off')
          closeLayer()
        },
      })
    },
  }
}

export function useAgentServerActions() {
  const discover = useDiscoverAgentServer()
  const remove = useRemoveAgentServer()
  return {
    busyId: discover.isPending ? discover.variables?.serverId : undefined,
    async discover(row: ServerRow) {
      try {
        await discover.mutateAsync({ serverId: row.id })
        toast(`Loading the tools of ${row.name}`)
      } catch (error) {
        toast(messageOf(error))
      }
    },
    edit: (row: ServerRow) => openSheetByKey(`server:${row.id}`),
    confirmRemove(row: ServerRow) {
      confirmDialog({
        title: `Remove ${row.name}?`,
        body: 'Agents lose its tools at once. Policies that name them stay, and match nothing.',
        confirmLabel: 'Remove server',
        danger: true,
        onConfirm: async () => {
          try {
            await remove.mutateAsync({ serverId: row.id })
            closeLayer()
            toast(`${row.name} removed`)
          } catch (error) {
            toast(messageOf(error))
          }
        },
      })
    },
  }
}

export function useEndpointActions() {
  const remove = useDeleteEndpoint()
  const rotate = useRotateEndpointSecret()
  const reveal = useRevealEndpointSecret()
  return {
    confirmDelete(endpoint: ApiEndpoint) {
      confirmDialog({
        title: 'Delete this endpoint?',
        body: `${endpoint.url} stops receiving events. Pending retries are dropped. Past deliveries stay in the log until they expire.`,
        confirmLabel: 'Delete endpoint',
        danger: true,
        onConfirm: async () => {
          try {
            await remove.mutateAsync({ id: endpoint.id })
            closeLayer()
            toast('Endpoint deleted')
          } catch (error) {
            toast(messageOf(error))
          }
        },
      })
    },
    confirmRotate(endpoint: ApiEndpoint) {
      confirmDialog({
        title: 'Rotate the signing secret?',
        body: `A new secret is generated for ${endpointName(endpoint)} and the old one stops working. Update your receiver right after.`,
        confirmLabel: 'Rotate secret',
        onConfirm: async () => {
          toast('Rotating the signing secret…')
          try {
            const revealed = await rotate.mutateAsync({ id: endpoint.id })
            secretNotice(revealed.secret)
          } catch (error) {
            toast(messageOf(error))
          }
        },
      })
    },
    async revealSecret(endpoint: ApiEndpoint) {
      try {
        const revealed = await reveal.mutateAsync({ id: endpoint.id })
        secretNotice(revealed.secret)
      } catch (error) {
        toast(messageOf(error))
      }
    },
    revealing: reveal.isPending,
  }
}

type ReplayTarget = { delivery: Delivery; endpoint: ApiEndpoint }

export function useReplayActions() {
  const retry = useReplayDelivery()
  const watch = useWatchRetry()
  const retryMany = useReplayDeliveries()

  async function replayOne({ delivery }: ReplayTarget) {
    try {
      const request = await retry.mutateAsync({
        webhookId: delivery.endpointId,
        deliveryId: delivery.id,
      })
      toast('Retry requested')
      const outcome = await watch.mutateAsync({
        webhookId: delivery.endpointId,
        requestId: request.id,
      })
      if (outcome.phase === 'failed') toast(outcome.message ?? 'The retry failed.')
      else if (outcome.phase === 'missing') toast('This retry was not found on the deployment.')
      else if (outcome.phase === 'done') toast('Retry sent. The new attempt shows in a moment.')
    } catch (error) {
      toast(messageOf(error))
    }
  }

  async function replayMany(targets: readonly ReplayTarget[]) {
    try {
      const summary = await retryMany.mutateAsync(
        targets.map((t) => ({ webhookId: t.delivery.endpointId, deliveryId: t.delivery.id }))
      )
      toast(summarizeRetryRequests(summary.ok, summary.er))
    } catch (error) {
      toast(messageOf(error))
    }
  }

  return {
    confirmOne(target: ReplayTarget) {
      const { delivery, endpoint } = target
      const retrying = delivery.status === 'wa'
      const stale = endpoint.broken && delivery.status !== 'ok'
      confirmDialog({
        title: retrying ? 'Retry this delivery now?' : 'Replay this delivery?',
        body: (
          <>
            The <Mono>{delivery.event}</Mono> event of {deliveryDate(delivery.at)} is sent again,
            right away, to <b className='font-medium'>{endpointName(endpoint)}</b>. The original
            attempt stays in the history.
          </>
        ),
        extra: stale ? (
          <Callout tone='wa' icon='tri' className='mb-3'>
            This endpoint answered {deliveryLabel(delivery)} before. If it is not fixed, the replay
            fails again.
          </Callout>
        ) : undefined,
        confirmLabel: retrying ? 'Retry now' : 'Replay',
        onConfirm: () => void replayOne(target),
      })
    },
    confirmEndpoint(endpoint: ApiEndpoint, targets: readonly Delivery[]) {
      confirmDialog({
        title: `Replay ${targets.length} failed ${targets.length > 1 ? 'deliveries' : 'delivery'}?`,
        body: (
          <>
            They are sent again, oldest first, to{' '}
            <b className='font-medium'>{endpointName(endpoint)}</b>. The original attempts stay in
            the history.
          </>
        ),
        extra: endpoint.broken ? (
          <Callout tone='wa' icon='tri' className='mb-3'>
            This endpoint is still failing. Most replays will fail again until it is fixed.
          </Callout>
        ) : undefined,
        confirmLabel: `Replay ${targets.length}`,
        onConfirm: () =>
          void replayMany([...targets].reverse().map((delivery) => ({ delivery, endpoint }))),
      })
    },
    confirmMany(
      title: string,
      body: string,
      label: string,
      targets: readonly ReplayTarget[],
      done?: () => void
    ) {
      confirmDialog({
        title,
        body,
        confirmLabel: label,
        onConfirm: async () => {
          await replayMany(targets)
          done?.()
        },
      })
    },
  }
}
