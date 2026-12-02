import { useNavigate } from '@tanstack/react-router'
import { useGetTenants } from '@/api/platform.api'
import { platformPath } from '@/lib/paths'
import { PageTenants } from '../ui/page-tenants'

export default function PageOrganisationsFeature() {
  const tenants = useGetTenants()
  const navigate = useNavigate()

  return (
    <PageTenants
      tenants={tenants.data ?? []}
      isLoading={tenants.isLoading}
      onOpen={(organisationId) =>
        navigate({ to: platformPath(`/organisations/${organisationId}`) })
      }
    />
  )
}
