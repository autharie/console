import { useState } from 'react'
import type { Schemas } from '@/api/api.client'
import { PageAutomaticUpgrades } from '@/domain/upgrades/pages/ui/page-automatic-upgrades'
import { useDeploymentId, useStore } from './store'
import { saveUpgradeSettings, settingsStore } from './settings-store'

export function SettingsAutomaticUpgradesPage() {
  const deploymentId = useDeploymentId()
  const { deployment } = useStore(settingsStore(deploymentId))
  const [saving, setSaving] = useState(false)

  const save = (request: Schemas.SetUpgradeSettingsRequest) => {
    if (saving) return
    setSaving(true)
    setTimeout(() => {
      saveUpgradeSettings(deploymentId, request)
      setSaving(false)
    }, 600)
  }

  return (
    <PageAutomaticUpgrades
      deployment={deployment}
      isLoading={false}
      isSaving={saving}
      onSave={save}
    />
  )
}
