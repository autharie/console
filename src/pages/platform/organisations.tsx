import { useNavigate } from '@tanstack/react-router'
import { PageTenants } from '@/domain/platform/pages/ui/page-tenants'
import { platformPath } from '@/lib/paths'
import { useTenants } from './platform-store'

export function PlatformOrganisationsPage() {
  const tenants = useTenants()
  const navigate = useNavigate()

  return (
    <PageTenants
      tenants={tenants}
      isLoading={false}
      onOpen={(organisationId) =>
        navigate({ to: platformPath(`/organisations/${organisationId}`) })
      }
    />
  )
}
