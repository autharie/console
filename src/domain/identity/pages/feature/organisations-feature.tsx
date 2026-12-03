import { useIdentityOrgs } from '@/api/identity.api'

import { OrganisationsPage } from '../ui/organisations-page'
import { paging } from './hooks'
import { parsePage } from './search'
import { useSearchState, useSheetFromUrl } from './url'

export function OrganisationsFeature() {
  const [search, update] = useSearchState(parsePage)
  useSheetFromUrl(search.sheet)
  const orgs = useIdentityOrgs().data ?? []
  const page = paging(orgs, search, update)
  return (
    <OrganisationsPage
      {...page}
      onOpen={(o) => update({ sheet: `iorg:${o.id}` })}
      onNew={() => update({ sheet: 'newiorg' })}
    />
  )
}
