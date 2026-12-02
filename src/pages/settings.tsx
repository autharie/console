import { useState } from 'react'
import { PageOrganisationSettings } from '@/domain/organisations/pages/ui/page-organisation-settings'

export function SettingsPage() {
  const [mcpEnabled, setMcpEnabled] = useState(true)

  return (
    <PageOrganisationSettings
      mcpEnabled={mcpEnabled}
      canManage
      isLoading={false}
      isSaving={false}
      onMcpEnabledChange={setMcpEnabled}
    />
  )
}
