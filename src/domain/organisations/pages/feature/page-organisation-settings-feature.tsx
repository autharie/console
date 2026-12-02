import { useGetOrganisationSettings, useSetMcpEnabled } from '@/api/organisation.api'
import { PageOrganisationSettings } from '../ui/page-organisation-settings'

export default function PageOrganisationSettingsFeature() {
  const settings = useGetOrganisationSettings()
  const save = useSetMcpEnabled()

  return (
    <PageOrganisationSettings
      mcpEnabled={settings.data?.mcpEnabled ?? false}
      canManage
      isLoading={settings.isLoading}
      isSaving={save.isPending}
      onMcpEnabledChange={(enabled) => save.mutate(enabled)}
    />
  )
}
