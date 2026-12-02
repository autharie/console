import { useState } from 'react'
import { useGetDataplanes, useGetTenants, useRegisterDataplane } from '@/api/platform.api'
import type { Issued } from '@/api/mock/platform.db'
import { API_URL, ISSUER_URL } from '@/data/platform/dataplanes'
import { PageDataPlanes } from '../ui/page-dataplanes'
import { RegisterDataPlaneSheet } from '../ui/register-dataplane-sheet'

export default function PageDataplanesFeature() {
  const dataplanes = useGetDataplanes()
  const tenants = useGetTenants()
  const register = useRegisterDataplane()
  const [registering, setRegistering] = useState(false)
  const [registered, setRegistered] = useState<Issued>()

  return (
    <>
      <PageDataPlanes
        dataplanes={dataplanes.data ?? []}
        isLoading={dataplanes.isLoading}
        canOperate
        onRegister={() => {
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
        organisations={tenants.data ?? []}
        onRegister={(request) => register.mutate(request, { onSuccess: setRegistered })}
        isRegistering={register.isPending}
        registered={registered}
        apiUrl={API_URL}
        issuerUrl={ISSUER_URL}
      />
    </>
  )
}
