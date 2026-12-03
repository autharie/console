import { registerAction, registerConfirm, registerSheet } from '@/components/mockup/layer'

import {
  cutoverOptions,
  currentDeploymentId,
  deleteDeploymentByName,
  pauseDeployment,
  pauseOptions,
  restartDeployment,
  restartOptions,
  resumeDeployment,
  retryFailed,
} from './pages/feature/lifecycle'
import { OffersSheet, RestoreSheet, ScheduleSheet, UpgradeSheet } from './pages/feature/sheets'

const target = (arg: string) => arg || currentDeploymentId()

registerSheet('upgrade', (arg) => <UpgradeSheet deploymentId={target(arg)} />)
registerSheet('schedule', () => <ScheduleSheet deploymentId={currentDeploymentId()} />)
registerSheet('restore', (arg) => (
  <RestoreSheet deploymentId={currentDeploymentId()} snapshot={arg || 'Dec 2, 03:00'} />
))
registerSheet('offers', () => <OffersSheet deploymentId={currentDeploymentId()} />)

registerConfirm('restart', (arg) => restartOptions(target(arg)))
registerConfirm('pause', (arg) => pauseOptions(target(arg)))
registerConfirm('cutover', (arg) => cutoverOptions(target(arg)))

registerAction('restart', (arg) => restartDeployment(target(arg)))
registerAction('pause', (arg) => pauseDeployment(target(arg)))
registerAction('resume', (arg) => resumeDeployment(target(arg)))
registerAction('retry', (arg) => retryFailed(arg))
registerAction('deldep', (name) => deleteDeploymentByName(name))
