import { useCanOperateFleet, usePlatformLocations } from '@/api/platform.api'
import { useProviders } from '@/api/organisation.api'
import { openDialog } from '@/components/mockup/layer'
import { parsePagedSearch } from '../../search'
import { LocationsPage } from '../ui/locations-page'
import { DeleteLocationDialog } from './delete-location-dialog'
import { gate } from './gate'
import { useSearchState } from './use-search-state'
import { useOpenSheet, useUrlSheet } from './use-url-sheet'

export function LocationsContainer() {
  const { search } = useSearchState(parsePagedSearch)
  const query = usePlatformLocations()
  const providers = useProviders()
  const canOperate = useCanOperateFleet()
  useUrlSheet(search.sheet)
  const openSheet = useOpenSheet()
  const state = gate(query)
  if (state) return state
  const names = new Map<string, string>(
    (providers.data ?? []).map((provider) => [provider.id, provider.name])
  )
  return (
    <LocationsPage
      rows={query.data ?? []}
      providerName={(provider) => names.get(provider) ?? provider}
      canOperate={canOperate}
      onNew={() => openSheet('location:new')}
      onEdit={(location) => openSheet(`location:edit:${location.key}`)}
      onDelete={(location) => openDialog(<DeleteLocationDialog location={location} />)}
    />
  )
}
