import { useCallback } from 'react'
import { useSearch } from '@tanstack/react-router'

import { useOrganisations } from '@/api/shared.api'
import { go, isSpaceRoute, orgPath, useRoute, withSearch } from '@/lib/nav'
import { withPageReset } from '@/lib/search'

import { parseOrgSearch, type OrgSearch } from '../../search'

type Change = { replace?: boolean; resetPage?: boolean }

const flatten = (search: OrgSearch) =>
  Object.fromEntries(
    Object.entries(search)
      .filter(([, value]) => value !== undefined)
      .map(([name, value]) => [name, String(value)])
  )

export function useOrgPage(tail: string) {
  const route = useRoute()
  const orgId = isSpaceRoute(route) ? route.orgId : ''
  const search = parseOrgSearch(useSearch({ strict: false }))
  const organisation = useOrganisations().data?.find((o) => o.id === orgId)

  const update = useCallback(
    (patch: Partial<OrgSearch>, { replace, resetPage }: Change = {}) => {
      const next = resetPage ? withPageReset(search, patch) : { ...search, ...patch }
      go(withSearch(orgPath(orgId, tail), flatten(parseOrgSearch(flatten(next)))), { replace })
    },
    [orgId, search, tail]
  )

  return {
    orgId,
    orgName: organisation?.name ?? '',
    orgRef: organisation?.ref ?? '',
    search,
    update,
  }
}

export const pageNumber = (search: OrgSearch) => search.page ?? 1
export const pageSizeOf = (search: OrgSearch) => search.pageSize ?? 10
