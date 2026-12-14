import { useScope } from '@/api/identity.api'
import { go, realmPath } from '@/lib/nav'

export function useOpenBuilder() {
  const scope = useScope()
  return (templateId: string) =>
    go(
      realmPath(
        scope.orgId,
        scope.deploymentId,
        scope.realmId,
        `branding/templates/${templateId}/edit`
      )
    )
}
