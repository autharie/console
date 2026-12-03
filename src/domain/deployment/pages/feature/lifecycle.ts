import { confirmDialog, toast, type ConfirmOptions } from '@/components/mockup/layer'
import { readDeploymentState, setRestored } from '@/api/mock/deployment.db'
import * as shared from '@/api/mock/shared.db'
import { ID } from '@/domain/shared/data/ids'
import { currentRoute, go, isSpaceRoute, orgPath } from '@/lib/nav'

export const deploymentLabel = (deploymentId: string): string =>
  shared.peek.deployment(deploymentId)?.name ?? 'this deployment'

export const deploymentSubject = (deploymentId: string): string =>
  shared.peek.deployment(deploymentId)?.name ?? 'This deployment'

export function currentDeploymentId(): string {
  const route = currentRoute()
  return isSpaceRoute(route) && route.deploymentId ? route.deploymentId : ID.dep.acmeProd
}

export const startUpgrade = (deploymentId: string) => {
  void shared.updateDeployment(deploymentId, {
    status: 'in',
    label: 'Upgrading',
    updated: 'Just now',
    updatedBy: 'Nathael B.',
  })
}

export const pauseDeployment = (deploymentId: string) => {
  void shared.updateDeployment(deploymentId, { status: 'wa', label: 'Paused' })
  toast(`${deploymentSubject(deploymentId)} is paused`)
}

export const resumeDeployment = (deploymentId: string) => {
  void shared.updateDeployment(deploymentId, { status: 'ok', label: 'Running' })
  toast(`${deploymentSubject(deploymentId)} is starting`)
}

export const deleteDeployment = (deploymentId: string) => {
  const deployment = shared.peek.deployment(deploymentId)
  if (!deployment) return
  const route = currentRoute()
  if (isSpaceRoute(route) && route.lv !== 'p') go(orgPath(deployment.orgId, 'deployments'))
  void shared.removeDeployment(deploymentId)
  toast(`${deployment.name} is being deleted`)
}

export const deleteDeploymentByName = (name: string) => {
  const deployment = shared.peek.deploymentByName(name)
  if (deployment) deleteDeployment(deployment.id)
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
  body: 'All pods stop. Users cannot sign in until you resume. Data is kept.',
  typeToConfirm: shared.peek.deployment(deploymentId)?.name,
  confirmLabel: 'Pause deployment',
  danger: true,
  onConfirm: () => pauseDeployment(deploymentId),
})

export function cutoverOptions(deploymentId: string): ConfirmOptions | null {
  const restored = readDeploymentState(deploymentId).restored
  if (!restored) return null
  return {
    title: `Move traffic to ${restored}?`,
    body: `auth.acme-sante.fr points to ${restored}. ${deploymentSubject(deploymentId)} stays available for 7 days in case you need to switch back.`,
    confirmLabel: 'Start cutover',
    danger: true,
    onConfirm: () => {
      void setRestored(deploymentId, null)
      toast(`Traffic moves to ${restored} within a minute`)
    },
  }
}

export const confirmRestart = (deploymentId: string) => confirmDialog(restartOptions(deploymentId))
export const confirmPause = (deploymentId: string) => confirmDialog(pauseOptions(deploymentId))
