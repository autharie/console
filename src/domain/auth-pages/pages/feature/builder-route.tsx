import { useParams, useSearch } from '@tanstack/react-router'
import { useEffect } from 'react'

import { useAuthPageDoc, useAuthTheme } from '@/api/auth-pages.api'
import { go, realmPath } from '@/lib/nav'
import { BuilderSkeleton } from '@/components/mockup/builder-skeleton'
import { QueryError } from '@/domain/branding/pages/feature/query-error'

import { paletteView } from '../../adapters/theme'
import { PAGE_TYPE_IDS } from '../../types'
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
  const page = useAuthPageDoc(type)
  const error = theme.error ?? page.error
  if (type === undefined) return null
  if ((!theme.data || !page.data) && error) {
    return (
      <QueryError
        error={error}
        onRetry={() => {
          void theme.refetch()
          void page.refetch()
        }}
      />
    )
  }
  if (!theme.data || !page.data) {
    return <BuilderSkeleton canvas='page' hint='Asking the data plane for the page…' />
  }
  return (
    <BuilderScreen
      key={type}
      pageType={type}
      initial={page.data.document}
      theme={paletteView(theme.data.theme)}
      ids={ids}
      search={search}
    />
  )
}
