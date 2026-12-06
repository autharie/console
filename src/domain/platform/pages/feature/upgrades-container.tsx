import { useState } from 'react'

import { apiMessage } from '@/api/deployment.api'
import { useDataplaneVersions, usePlatformDataPlanes, useUpgradeRequests } from '@/api/platform.api'
import { paginate } from '@/components/mockup'
import { confirmByKey } from '@/components/mockup/layer'
import { pickedVersion, versionsNote } from '../../adapters/dataplane-versions'
import { parsePagedSearch } from '../../search'
import { UpgradesPage } from '../ui/upgrades-page'
import { gate } from './gate'
import { useSearchState } from './use-search-state'

export function UpgradesContainer() {
  const { search, update } = useSearchState(parsePagedSearch)
  const planes = usePlatformDataPlanes().data ?? []
  const query = useUpgradeRequests()
  const offered = useDataplaneVersions()
  const requests = query.data ?? []
  const versions = offered.data?.data ?? []
  const [dataPlane, setDataPlane] = useState('all')
  const [picked, setVersion] = useState('')
  const version = pickedVersion(picked, versions)
  const pageSize = search.pageSize ?? 10
  const page = paginate(requests, search.page ?? 1, pageSize)
  const state = gate(query)
  if (state) return state
  return (
    <UpgradesPage
      dataPlaneNames={planes.map((d) => d.name)}
      versions={versions}
      versionsNote={
        offered.isLoading
          ? 'Loading the published versions…'
          : offered.error
            ? apiMessage(offered.error)
            : versionsNote(offered.data)
      }
      dataPlane={dataPlane}
      onDataPlane={setDataPlane}
      version={version}
      onVersion={setVersion}
      onStart={() => version && confirmByKey(`startup:${dataPlane}|${version}`)}
      rows={page.rows}
      total={page.total}
      page={search.page ?? 1}
      pageSize={pageSize}
      onPage={(next) => update({ page: next === 1 ? undefined : next })}
    />
  )
}
