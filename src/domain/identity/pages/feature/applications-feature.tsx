import { useBindIdentityClient, useIdentityApplications } from '@/api/identity.api'

import { ApplicationsPage } from '../ui/applications-page'
import { paging } from './hooks'
import { parseApplications } from './search'
import { useSearchState, useSheetFromUrl } from './url'

export function ApplicationsFeature() {
  useBindIdentityClient()
  const [search, update] = useSearchState(parseApplications)
  useSheetFromUrl(search.sheet)
  const applications = useIdentityApplications().data ?? []
  const page = paging(applications, search, update)
  return (
    <ApplicationsPage
      {...page}
      onOpen={(a) => update({ sheet: `app:${a.id}` })}
      onNew={() => update({ sheet: 'newapp' })}
    />
  )
}
