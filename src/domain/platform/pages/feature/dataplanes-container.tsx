import { useParams } from '@tanstack/react-router'

import { platformActions, usePlacedDeployments, usePlatformDataPlanes } from '@/api/platform.api'
import { paginate } from '@/components/mockup'
import { confirmByKey, toast } from '@/components/mockup/layer'
import { go, platformPath } from '@/lib/nav'
import { parsePagedSearch } from '../../search'
import { DataPlanePage } from '../ui/dataplane-page'
import { DataPlanesPage } from '../ui/dataplanes-page'
import { useOpenSheet, useUrlSheet } from './use-url-sheet'
import { useSearchState } from './use-search-state'

export function DataPlanesContainer() {
  const { search, update } = useSearchState(parsePagedSearch)
  const planes = usePlatformDataPlanes().data ?? []
  useUrlSheet(search.sheet)
  const openSheet = useOpenSheet()
  const pageSize = search.pageSize ?? 10
  const page = paginate(planes, search.page ?? 1, pageSize)
  return (
    <DataPlanesPage
      rows={page.rows}
      total={page.total}
      page={search.page ?? 1}
      pageSize={pageSize}
      onPage={(next) => update({ page: next === 1 ? undefined : next })}
      onOpen={(plane) => go(platformPath(`dataplanes/${plane.id}`))}
      onRegister={() => openSheet('register')}
    />
  )
}

export function DataPlaneContainer() {
  const { dataplaneId } = useParams({ strict: false }) as { dataplaneId?: string }
  const planes = usePlatformDataPlanes().data
  const plane = planes?.find((d) => d.id === dataplaneId)
  const placed = usePlacedDeployments(dataplaneId ?? '').data ?? []
  if (!plane) return null
  return (
    <DataPlanePage
      plane={plane}
      placed={placed}
      onBack={() => go(platformPath('dataplanes'))}
      onReissue={() => confirmByKey(`reissue:${plane.id}`)}
      onDrain={() => confirmByKey(`drain:${plane.id}`)}
      onUndrain={async () => {
        await platformActions.undrain(plane.id)
        toast(`${plane.name} accepts deployments again`)
      }}
      onMapStandard={async () => {
        await platformActions.mapStandardStorage()
        toast('Retrying with storage class "standard"')
      }}
    />
  )
}
