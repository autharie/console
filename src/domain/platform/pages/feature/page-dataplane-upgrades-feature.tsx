import { useState } from 'react'
import type { Schemas } from '@/api/api.client'
import { useGetDataplanes, useGetUpgrades, useRequestUpgrade } from '@/api/platform.api'
import { isVersion } from '@/domain/upgrades/version'
import { toRows } from '../../dataplane-upgrades'
import { PageDataplaneUpgrades } from '../ui/page-dataplane-upgrades'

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

export default function PageDataplaneUpgradesFeature() {
  const upgrades = useGetUpgrades()
  const dataplanes = useGetDataplanes()
  const upgrade = useRequestUpgrade()
  const [refusal, setRefusal] = useState<string>()
  const [started, setStarted] = useState(false)

  const start = (request: Schemas.UpgradeDataplanesRequest) => {
    const refused = refusalFor(request, dataplanes.data ?? [])

    setRefusal(refused)
    setStarted(!refused)
    if (!refused) upgrade.mutate(request)
  }

  return (
    <PageDataplaneUpgrades
      rows={toRows(upgrades.data ?? [])}
      dataplanes={dataplanes.data ?? []}
      isLoading={upgrades.isLoading || dataplanes.isLoading}
      canOperate
      isStarting={upgrade.isPending}
      refusal={refusal}
      started={started}
      onStart={start}
    />
  )
}
