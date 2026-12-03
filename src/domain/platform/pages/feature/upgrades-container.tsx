import { useState } from 'react'

import { usePlatformDataPlanes, useUpgradeRequests } from '@/api/platform.api'
import { paginate } from '@/components/mockup'
import { confirmByKey } from '@/components/mockup/layer'
import { UPGRADE_VERSIONS } from '../../data/upgrades'
import { parsePagedSearch } from '../../search'
import { UpgradesPage } from '../ui/upgrades-page'
import { gate } from './gate'
import { useSearchState } from './use-search-state'

export function UpgradesContainer() {
  const { search, update } = useSearchState(parsePagedSearch)
  const planes = usePlatformDataPlanes().data ?? []
  const query = useUpgradeRequests()
  const requests = query.data ?? []
  const [dataPlane, setDataPlane] = useState('all')
  const [version, setVersion] = useState<string>(UPGRADE_VERSIONS[0])
  const pageSize = search.pageSize ?? 10
  const page = paginate(requests, search.page ?? 1, pageSize)
  const state = gate(query)
  if (state) return state
  return (
    <UpgradesPage
      dataPlaneNames={planes.map((d) => d.name)}
      versions={UPGRADE_VERSIONS}
      dataPlane={dataPlane}
      onDataPlane={setDataPlane}
      version={version}
      onVersion={setVersion}
      onStart={() => confirmByKey(`startup:${dataPlane}|${version}`)}
      rows={page.rows}
      total={page.total}
      page={search.page ?? 1}
      pageSize={pageSize}
      onPage={(next) => update({ page: next === 1 ? undefined : next })}
    />
  )
}
