import { useParams, useSearch } from '@tanstack/react-router'
import { useEffect } from 'react'

import { useAuthPageDocs, useAuthTheme } from '@/api/auth-pages.api'
import { go, realmPath } from '@/lib/nav'
import { Skeleton } from '@/components/ui/skeleton'
import { QueryError } from '@/domain/branding/pages/feature/query-error'

import { PAGE_TYPE_IDS } from '../../types'
import { seedDoc } from '../../model/seed'
import { savedOf } from '../../model/status'
import { BuilderScreen } from './builder-screen'
import { parseBuilderSearch } from './builder-search'
import { useRealmIds } from './use-realm-ids'

export function BuilderRoute() {
  const search = parseBuilderSearch(useSearch({ strict: false }))
  const ids = useRealmIds()
  const { pageType } = useParams({ strict: false })
  const type = PAGE_TYPE_IDS.find((id) => id === pageType)
  const unknownType = type === undefined
  useEffect(() => {
    if (unknownType) {
      go(realmPath(ids.orgId, ids.deploymentId, ids.realmId, 'branding/pages'), { replace: true })
    }
  }, [unknownType, ids.orgId, ids.deploymentId, ids.realmId])
  const theme = useAuthTheme()
  const docs = useAuthPageDocs()
  const error = theme.error ?? docs.error
  if (type === undefined) return null
  if ((!theme.data || !docs.data) && error) {
    return (
      <QueryError
        error={error}
        onRetry={() => {
          void theme.refetch()
          void docs.refetch()
        }}
      />
    )
  }
  if (!theme.data || !docs.data) return <Skeleton className='h-96 w-full' />
  const saved = savedOf(docs.data, type)
  return (
    <BuilderScreen
      key={type}
      pageType={type}
      initial={saved?.document ?? seedDoc(type)}
      version={saved?.version ?? null}
      theme={theme.data.theme}
      ids={ids}
      search={search}
    />
  )
}
