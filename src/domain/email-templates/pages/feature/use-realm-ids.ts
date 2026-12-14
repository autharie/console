import { useParams } from '@tanstack/react-router'

export function useRealmIds() {
  const params = useParams({ strict: false })
  return {
    orgId: params.orgId ?? '',
    deploymentId: params.deploymentId ?? '',
    realmId: params.realmId ?? '',
    templateId: params.templateId ?? '',
  }
}
