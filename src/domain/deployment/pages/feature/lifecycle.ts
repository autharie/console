import { apiMessage, deploymentKeys, startDeployment, stopDeployment } from '@/api/deployment.api'
import { createApi } from '@/api/http'
import { queryClient } from '@/api/query-client'
import { sharedKeys } from '@/api/shared.keys'
import { useRemoveDeployment } from '@/api/shared.api'
import * as shared from '@/api/mock/shared.db'
import { confirmDialog, toast, type ConfirmOptions } from '@/components/mockup/layer'
import type { Recovery } from '../../adapters/backups'
import { currentRoute, go, isSpaceRoute, orgPath } from '@/lib/nav'

export const deploymentLabel = (deploymentId: string): string =>
  shared.peek.deployment(deploymentId)?.name ?? 'this deployment'

export const deploymentSubject = (deploymentId: string): string =>
  shared.peek.deployment(deploymentId)?.name ?? 'This deployment'

export function currentDeploymentId(): string | null {
  const route = currentRoute()
  return isSpaceRoute(route) && route.deploymentId ? route.deploymentId : null
}

const orgOf = (deploymentId: string): string => {
  const route = currentRoute()
  return shared.peek.deployment(deploymentId)?.orgId ?? (isSpaceRoute(route) ? route.orgId : '')
}

const refresh = (orgId: string, deploymentId: string) =>
  Promise.all([
    queryClient.invalidateQueries({ queryKey: deploymentKeys.state(deploymentId) }),
    queryClient.invalidateQueries({ queryKey: sharedKeys.orgDeployments(orgId) }),
  ])

export function pauseDeployment(deploymentId: string) {
  const orgId = orgOf(deploymentId)
  stopDeployment(orgId, deploymentId)
    .then(() => {
      void refresh(orgId, deploymentId)
      toast(`${deploymentSubject(deploymentId)} is paused`)
    })
    .catch((error: unknown) => toast(apiMessage(error)))
}

export function resumeDeployment(deploymentId: string) {
  const orgId = orgOf(deploymentId)
  startDeployment(orgId, deploymentId)
    .then(() => {
      void refresh(orgId, deploymentId)
      toast(`${deploymentSubject(deploymentId)} is starting`)
    })
    .catch((error: unknown) => toast(apiMessage(error)))
}

export function useDeleteDeployment() {
  const remove = useRemoveDeployment()
  return (deploymentId: string) => {
    const deployment = shared.peek.deployment(deploymentId)
    if (!deployment) return
    remove.mutate(
      { orgId: deployment.orgId, id: deploymentId },
      {
        onSuccess: () => {
          const route = currentRoute()
          if (isSpaceRoute(route) && route.lv !== 'p') go(orgPath(deployment.orgId, 'deployments'))
          toast(`${deployment.name} is being deleted`)
        },
        onError: (error) => toast(apiMessage(error)),
      }
    )
  }
}

export function deleteDeploymentById(deploymentId: string) {
  const deployment = shared.peek.deployment(deploymentId)
  if (!deployment) return
  createApi()
    .delete('/organisations/{organisation_id}/deployments/{deployment_id}', {
      path: { organisation_id: deployment.orgId, deployment_id: deployment.id },
    })
    .then(() => {
      void queryClient.invalidateQueries({ queryKey: sharedKeys.orgDeployments(deployment.orgId) })
      void queryClient.invalidateQueries({ queryKey: sharedKeys.realms })
      toast(`${deployment.name} is being deleted`)
    })
    .catch((error: unknown) => toast(apiMessage(error)))
}

export const restartDeployment = (deploymentId: string) =>
  toast(`Rolling restart of ${deploymentLabel(deploymentId)} started`)

export function retryFailed(deploymentId?: string) {
  const target = deploymentId || shared.firstFailedDeploymentId()
  if (target) void shared.retryDeployment(target)
  toast('Retrying with storage class "standard"')
}

export const restartOptions = (deploymentId: string): ConfirmOptions => ({
  title: `Restart ${deploymentLabel(deploymentId)}?`,
  body: 'Pods restart one at a time. Sign-ins keep working. About 2 minutes.',
  confirmLabel: 'Restart',
  onConfirm: () => restartDeployment(deploymentId),
})

export const pauseOptions = (deploymentId: string): ConfirmOptions => ({
  title: `Pause ${deploymentLabel(deploymentId)}?`,
  body: 'All pods stop. Users cannot sign in until you resume. Data is kept. A paused deployment is still billed.',
  typeToConfirm: shared.peek.deployment(deploymentId)?.name,
  confirmLabel: 'Pause deployment',
  danger: true,
  onConfirm: () => pauseDeployment(deploymentId),
})

export function cutoverConfirm(
  source: string,
  recovery: Recovery,
  onConfirm: () => void
): ConfirmOptions {
  return {
    title: `Move traffic to ${recovery.name}?`,
    body: `The address of ${source} will point to ${recovery.name}. Both keep running, and running the cutover again moves traffic back.`,
    confirmLabel: 'Start cutover',
    danger: true,
    onConfirm,
  }
}

export const confirmRestart = (deploymentId: string) => confirmDialog(restartOptions(deploymentId))
export const confirmPause = (deploymentId: string) => confirmDialog(pauseOptions(deploymentId))
