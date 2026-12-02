import { useState } from 'react'
import { useNavigate, useParams } from '@tanstack/react-router'
import { Server } from 'lucide-react'
import type { Schemas } from '@/api/api.client'
import { EmptyState, Page } from '@/components/layout/page'
import { API_URL, ISSUER_URL } from '@/data/platform/dataplanes'
import { ESTATE } from '@/data/platform/estate'
import { PageDataPlaneDetail } from '@/domain/dataplanes/pages/ui/page-dataplane-detail'
import { platformPath } from '@/lib/paths'
import { reissueCredential, removeDataplane, setService, useDataplanes } from './platform-store'

export function PlatformDataplaneDetailPage() {
  const { dataplaneId } = useParams({ strict: false }) as { dataplaneId?: string }
  const dataplane = useDataplanes().find((plane) => plane.id === dataplaneId)
  const navigate = useNavigate()

  const [pending, setPending] = useState<Schemas.ServiceIntent>()
  const [isReissuing, setIsReissuing] = useState(false)
  const [reissued, setReissued] = useState<{ clientId: string; clientSecret: string }>()
  const [refusal, setRefusal] = useState<string>()

  if (!dataplane) {
    return (
      <Page>
        <EmptyState
          icon={<Server className='h-5 w-5' />}
          title='No such data plane'
          description='It may have been removed since this link was made.'
        />
      </Page>
    )
  }

  const deployments = ESTATE.filter(
    ({ deployment }) => deployment.dataplane_id === dataplane.id
  ).map(({ deployment }) => deployment)

  const changeService = (service: Schemas.ServiceIntent) => {
    setRefusal(undefined)
    setPending(service)

    window.setTimeout(() => {
      setService(dataplane.id, service)
      setPending(undefined)
    }, 500)
  }

  const reissue = () => {
    setRefusal(undefined)

    // A cluster still being created has no Herald yet, so there is nothing to
    // re-issue and the platform says so.
    if (!dataplane.herald) {
      setRefusal(
        'No Herald has registered on this data plane yet, so there is no credential to re-issue.'
      )
      return
    }

    setIsReissuing(true)
    window.setTimeout(() => {
      const issued = reissueCredential(dataplane.id)
      if (issued) setReissued({ clientId: issued.clientId, clientSecret: issued.clientSecret })
      setIsReissuing(false)
    }, 600)
  }

  return (
    <PageDataPlaneDetail
      dataplane={dataplane}
      deployments={deployments}
      isLoading={false}
      canOperate
      onSetService={changeService}
      pending={pending}
      refusal={refusal}
      onReissue={reissue}
      isReissuing={isReissuing}
      onDelete={() => {
        void navigate({ to: platformPath('/dataplanes') }).then(() => removeDataplane(dataplane.id))
      }}
      isDeleting={false}
      reissued={reissued}
      onCredentialDismissed={() => setReissued(undefined)}
      apiUrl={API_URL}
      issuerUrl={ISSUER_URL}
    />
  )
}
