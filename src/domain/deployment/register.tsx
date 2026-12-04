import type { ReactNode } from 'react'

import {
  registerAction,
  registerConfirm,
  registerSheet,
  type ConfirmOptions,
} from '@/components/mockup/layer'

import {
  currentDeploymentId,
  deleteDeploymentById,
  pauseDeployment,
  pauseOptions,
  restartDeployment,
  restartOptions,
  resumeDeployment,
  retryFailed,
} from './pages/feature/lifecycle'
import { ActionSheet } from './pages/feature/action-sheet'
import { OffersSheet, RestoreSheet, ScheduleSheet, UpgradeSheet } from './pages/feature/sheets'

const idOf = (arg: string): string | null => arg || currentDeploymentId()

const withTarget = (arg: string, run: (deploymentId: string) => void) => {
  const deploymentId = idOf(arg)
  if (deploymentId) run(deploymentId)
}

const sheetFor = (arg: string, render: (deploymentId: string) => ReactNode) => {
  const deploymentId = idOf(arg)
  return deploymentId ? render(deploymentId) : null
}

const confirmFor = (arg: string, build: (deploymentId: string) => ConfirmOptions) => {
  const deploymentId = idOf(arg)
  return deploymentId ? build(deploymentId) : null
}

registerSheet('upgrade', (arg) => sheetFor(arg, (id) => <UpgradeSheet deploymentId={id} />))
registerSheet('schedule', () => sheetFor('', (id) => <ScheduleSheet deploymentId={id} />))
registerSheet('restore', (arg) =>
  sheetFor('', (id) => <RestoreSheet deploymentId={id} snapshot={arg} />)
)
registerSheet('action', (arg) =>
  sheetFor('', (id) => <ActionSheet deploymentId={id} actionId={arg} />)
)
registerSheet('offers', () => sheetFor('', (id) => <OffersSheet deploymentId={id} />))

registerConfirm('restart', (arg) => confirmFor(arg, restartOptions))
registerConfirm('pause', (arg) => confirmFor(arg, pauseOptions))

registerAction('restart', (arg) => withTarget(arg, restartDeployment))
registerAction('pause', (arg) => withTarget(arg, pauseDeployment))
registerAction('resume', (arg) => withTarget(arg, resumeDeployment))
registerAction('retry', (arg) => retryFailed(arg))
registerAction('deldep', (id) => deleteDeploymentById(id))
