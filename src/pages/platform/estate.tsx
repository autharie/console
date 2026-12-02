import { useState } from 'react'
import { useSearch } from '@tanstack/react-router'
import { ESTATE } from '@/data/platform/estate'
import { PageEstate } from '@/domain/platform/pages/ui/page-estate'
import { WHOLE_ESTATE, type EstateFilters } from '@/domain/platform/estate-filters'
import { useBackupAsk } from './use-backup-ask'

function matches(filters: EstateFilters) {
  return ({ deployment, organisation, region }: (typeof ESTATE)[number]) =>
    (!filters.organisationId || organisation.id === filters.organisationId) &&
    (!filters.dataplaneId || deployment.dataplane_id === filters.dataplaneId) &&
    (!filters.region || region === filters.region) &&
    (!filters.status || deployment.status === filters.status)
}

export function PlatformEstatePage() {
  // A link from the organisations screen arrives already narrowed.
  const { organisation_id } = useSearch({ strict: false }) as { organisation_id?: string }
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
      deployments={ESTATE.filter(matches(filters))}
      isLoading={false}
      filters={filters}
      onFilter={setFilters}
      asking={ask.asking}
      onAskForBackup={ask.askFor}
      outcome={ask.outcome}
    />
  )
}
