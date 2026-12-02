import { useState } from 'react'
import { useSearch } from '@tanstack/react-router'
import type { Schemas } from '@/api/api.client'
import { useGetEstate } from '@/api/platform.api'
import { WHOLE_ESTATE, type EstateFilters } from '../../estate-filters'
import { PageEstate } from '../ui/page-estate'
import { useBackupAsk } from './use-backup-ask'

function matches(filters: EstateFilters) {
  return ({ deployment, organisation, region }: Schemas.EstateDeployment) =>
    (!filters.organisationId || organisation.id === filters.organisationId) &&
    (!filters.dataplaneId || deployment.dataplane_id === filters.dataplaneId) &&
    (!filters.region || region === filters.region) &&
    (!filters.status || deployment.status === filters.status)
}

export default function PageEstateFeature() {
  const { organisation_id } = useSearch({ strict: false }) as { organisation_id?: string }
  const estate = useGetEstate()
  const [filters, setFilters] = useState<EstateFilters>({
    ...WHOLE_ESTATE,
    organisationId: organisation_id,
  })

  const ask = useBackupAsk(
    (row) =>
      `${row.organisation.name} / ${row.deployment.name}: the data plane has been told. The archive appears in that deployment's backups once it reports one.`
  )

  return (
    <PageEstate
      deployments={(estate.data ?? []).filter(matches(filters))}
      isLoading={estate.isLoading}
      filters={filters}
      onFilter={setFilters}
      asking={ask.asking}
      onAskForBackup={ask.askFor}
      outcome={ask.outcome}
    />
  )
}
