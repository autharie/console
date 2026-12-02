import { useState } from 'react'
import type { Schemas } from '@/api/api.client'
import { toRows } from '@/domain/platform/dataplane-upgrades'
import { PageDataplaneUpgrades } from '@/domain/platform/pages/ui/page-dataplane-upgrades'
import { isVersion } from '@/domain/upgrades/version'
import { requestUpgrade, useDataplanes, usePlatform } from './platform-store'

/** What the platform would say to a request that cannot be taken. */
function refusalFor(
  request: Schemas.UpgradeDataplanesRequest,
  dataplanes: Schemas.DataPlane[]
): string | undefined {
  const version = request.target_version

  if (!isVersion(version)) {
    return `'${version}' is not a version. Give an exact one, such as 0.1.3.`
  }

  const targeted =
    request.dataplane_ids === 'all'
      ? dataplanes
      : dataplanes.filter((plane) => request.dataplane_ids.includes(plane.id))

  if (targeted.length > 0 && targeted.every((plane) => plane.operator_version === version)) {
    return targeted.length === 1
      ? `${targeted[0].region} already runs ${version}.`
      : `Every data plane picked already runs ${version}.`
  }

  return undefined
}

export function PlatformDataplaneUpgradesPage() {
  const { upgrades } = usePlatform()
  const dataplanes = useDataplanes()
  const [refusal, setRefusal] = useState<string>()
  const [started, setStarted] = useState(false)

  const start = (request: Schemas.UpgradeDataplanesRequest) => {
    const refused = refusalFor(request, dataplanes)

    setRefusal(refused)
    setStarted(!refused)
    if (!refused) requestUpgrade(request)
  }

  return (
    <PageDataplaneUpgrades
      rows={toRows(upgrades)}
      dataplanes={dataplanes}
      isLoading={false}
      canOperate
      isStarting={false}
      refusal={refusal}
      started={started}
      onStart={start}
    />
  )
}
