import { useState } from 'react'
import { PageVersion } from '@/domain/upgrades/pages/ui/page-version'
import { progressOf } from '@/domain/upgrades/progress'
import { useDeploymentId, useStore } from './store'
import { settingsStore, startUpgrade } from './settings-store'

export function SettingsVersionPage() {
  const deploymentId = useDeploymentId()
  const { deployment, releases, inFlight } = useStore(settingsStore(deploymentId))
  const [starting, setStarting] = useState(false)

  const upgrade = (version: string) => {
    if (starting) return
    setStarting(true)
    setTimeout(() => {
      startUpgrade(deploymentId, version)
      setStarting(false)
    }, 700)
  }

  return (
    <PageVersion
      deployment={deployment}
      releases={releases}
      progress={progressOf(inFlight)}
      isLoading={false}
      isUpgrading={starting}
      onUpgrade={upgrade}
    />
  )
}
