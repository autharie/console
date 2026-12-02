import { useState } from 'react'
import { PageDataPlanes } from '@/domain/dataplanes/pages/ui/page-dataplanes'
import { RegisterDataPlaneSheet } from '@/domain/dataplanes/pages/ui/register-dataplane-sheet'
import { API_URL, ISSUER_URL } from '@/data/platform/dataplanes'
import { registerDataplane, useDataplanes, useTenants, type Issued } from './platform-store'

export function PlatformDataplanesPage() {
  const dataplanes = useDataplanes()
  const tenants = useTenants()
  const [registering, setRegistering] = useState(false)
  const [registered, setRegistered] = useState<Issued>()

  return (
    <>
      <PageDataPlanes
        dataplanes={dataplanes}
        isLoading={false}
        canOperate
        onRegister={() => {
          // The previous answer holds a secret; start from nothing.
          setRegistered(undefined)
          setRegistering(true)
        }}
      />

      <RegisterDataPlaneSheet
        open={registering}
        onOpenChange={(open) => {
          setRegistering(open)
          if (!open) setRegistered(undefined)
        }}
        organisations={tenants}
        onRegister={(request) => setRegistered(registerDataplane(request))}
        isRegistering={false}
        registered={registered}
        apiUrl={API_URL}
        issuerUrl={ISSUER_URL}
      />
    </>
  )
}
