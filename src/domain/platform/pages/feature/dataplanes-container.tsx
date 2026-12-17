import { useParams } from '@tanstack/react-router'

import {
  platformActions,
  usePlacedDeployments,
  useDataPlaneAccess,
  usePlatformDataPlane,
  usePlatformDataPlanes,
} from '@/api/platform.api'
import { EmptyState, paginate } from '@/components/mockup'
import { confirmByKey, toast } from '@/components/mockup/layer'
import { go, platformPath } from '@/lib/nav'
import { parsePagedSearch } from '../../search'
import { DataPlanePage } from '../ui/dataplane-page'
import { DataPlanesPage } from '../ui/dataplanes-page'
import { attempt } from '../../notify'
import { gate } from './gate'
import { useOpenSheet, useUrlSheet } from './use-url-sheet'
import { useSearchState } from './use-search-state'

export function DataPlanesContainer() {
  const { search, update } = useSearchState(parsePagedSearch)
  const query = usePlatformDataPlanes()
  const planes = query.data ?? []
  useUrlSheet(search.sheet)
  const openSheet = useOpenSheet()
  const pageSize = search.pageSize ?? 10
  const page = paginate(planes, search.page ?? 1, pageSize)
  const state = gate(query)
  if (state) return state
  return (
    <DataPlanesPage
      rows={page.rows}
      total={page.total}
      page={search.page ?? 1}
      pageSize={pageSize}
      onPage={(next) => update({ page: next === 1 ? undefined : next })}
      onOpen={(plane) => go(platformPath(`dataplanes/${plane.id}`))}
      onBuild={() => openSheet('build')}
      onRegister={() => openSheet('register')}
    />
  )
}

export function DataPlaneContainer() {
  const { search } = useSearchState(parsePagedSearch)
  useUrlSheet(search.sheet)
  const { dataplaneId } = useParams({ strict: false }) as { dataplaneId?: string }
  const openSheet = useOpenSheet()
  const query = usePlatformDataPlane(dataplaneId ?? '')
  const plane = query.data?.plane
  const placedQuery = usePlacedDeployments(dataplaneId ?? '')
  const access = useDataPlaneAccess(dataplaneId ?? '', Boolean(plane?.shared))
  const placed = placedQuery.data ?? []
  const state = gate(query, placedQuery)
  if (state) return state
  if (!plane) return <EmptyState>Data plane not found.</EmptyState>
  return (
    <DataPlanePage
      plane={plane}
      placed={placed}
      removable={query.data?.removable ?? false}
      onBack={() => go(platformPath('dataplanes'))}
      onDeployment={(d) => go(platformPath(`deployments/${d.id}`))}
      onReissue={() => confirmByKey(`reissue:${plane.id}`)}
      onDrain={() => confirmByKey(`drain:${plane.id}`)}
      access={plane.shared ? (access.data ?? null) : undefined}
      onReshape={() => openSheet(`shape:${plane.id}`)}
      onEditOrganisations={() => openSheet(`organisations:${plane.id}`)}
      onRemove={() => confirmByKey(`rmplane:${plane.id}`)}
      onUndrain={() =>
        void attempt(async () => {
          await platformActions.undrain(plane.id)
          toast(`${plane.name} accepts deployments again`)
        })
      }
    />
  )
}
