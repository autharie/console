import { useState } from 'react'
import { useNavigate, useParams } from '@tanstack/react-router'
import { Server } from 'lucide-react'
import type { Schemas } from '@/api/api.client'
import {
  useGetDataplanes,
  useGetEstate,
  useReissueCredential,
  useRemoveDataplane,
  useSetService,
} from '@/api/platform.api'
import { EmptyState, Page } from '@/components/layout/page'
import { API_URL, ISSUER_URL } from '@/data/platform/dataplanes'
import { platformPath } from '@/lib/paths'
import { PageDataPlaneDetail } from '../ui/page-dataplane-detail'

export default function PageDataplaneDetailFeature() {
  const { dataplaneId } = useParams({ strict: false }) as { dataplaneId?: string }
  const dataplanes = useGetDataplanes()
  const estate = useGetEstate()
  const setService = useSetService()
  const reissue = useReissueCredential()
  const remove = useRemoveDataplane()
  const navigate = useNavigate()
  const dataplane = (dataplanes.data ?? []).find((plane) => plane.id === dataplaneId)

  const [reissued, setReissued] = useState<{ clientId: string; clientSecret: string }>()
  const [refusal, setRefusal] = useState<string>()

  if (!dataplane) {
    if (dataplanes.isLoading) return null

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

  const deployments = (estate.data ?? [])
    .filter(({ deployment }) => deployment.dataplane_id === dataplane.id)
    .map(({ deployment }) => deployment)

  const changeService = (service: Schemas.ServiceIntent) => {
    setRefusal(undefined)
    setService.mutate({ dataplaneId: dataplane.id, service })
  }

  const reissueCredential = () => {
    setRefusal(undefined)

    if (!dataplane.herald) {
      setRefusal(
        'No Herald has registered on this data plane yet, so there is no credential to re-issue.'
      )
      return
    }

    reissue.mutate(dataplane.id, {
      onSuccess: (issued) => {
        if (issued) setReissued({ clientId: issued.clientId, clientSecret: issued.clientSecret })
      },
    })
  }

  return (
    <PageDataPlaneDetail
      dataplane={dataplane}
      deployments={deployments}
      isLoading={estate.isLoading}
      canOperate
      onSetService={changeService}
      pending={setService.isPending ? setService.variables?.service : undefined}
      refusal={refusal}
      onReissue={reissueCredential}
      isReissuing={reissue.isPending}
      onDelete={() => {
        void navigate({ to: platformPath('/dataplanes') }).then(() => remove.mutate(dataplane.id))
      }}
      isDeleting={false}
      reissued={reissued}
      onCredentialDismissed={() => setReissued(undefined)}
      apiUrl={API_URL}
      issuerUrl={ISSUER_URL}
    />
  )
}
