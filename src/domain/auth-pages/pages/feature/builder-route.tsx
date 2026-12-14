import { useParams, useSearch } from '@tanstack/react-router'
import { useEffect } from 'react'

import { useAuthPageDoc, useThemes } from '@/api/auth-themes.api'
import { go } from '@/lib/nav'
import { BuilderSkeleton } from '@/components/mockup/builder-skeleton'
import { QueryError } from '@/domain/branding/pages/feature/query-error'

import { paletteView } from '../../adapters/theme'
import { findTheme, themeOf } from '../../model/themes'
import { PAGE_TYPE_IDS } from '../../types'
import { BuilderScreen } from './builder-screen'
import { parseBuilderSearch } from './builder-search'
import { useLook } from './look-store'
import { themePath, themesPath } from './theme-paths'
import { useRealmIds } from './use-realm-ids'

export function BuilderRoute() {
  const search = parseBuilderSearch(useSearch({ strict: false }))
  const ids = useRealmIds()
  const { pageType, themeId = '' } = useParams({ strict: false })
  const type = PAGE_TYPE_IDS.find((id) => id === pageType)
  const themes = useThemes()
  const look = useLook()
  const theme = themes.data ? findTheme(themes.data, themeId) : undefined
  const missingTheme = themes.data !== undefined && theme === undefined
  const unknownType = type === undefined
  const { orgId, deploymentId, realmId } = ids
  useEffect(() => {
    const here = { orgId, deploymentId, realmId }
    if (missingTheme) go(themesPath(here), { replace: true })
    else if (unknownType) go(themePath(here, themeId), { replace: true })
  }, [missingTheme, unknownType, orgId, deploymentId, realmId, themeId])
  const page = useAuthPageDoc(themeId, type)
  const error = themes.error ?? page.error
  if (type === undefined || missingTheme) return null
  if ((!theme || !page.data) && error) {
    return (
      <QueryError
        error={error}
        onRetry={() => {
          void themes.refetch()
          void page.refetch()
        }}
      />
    )
  }
  if (!theme || !page.data) {
    return <BuilderSkeleton canvas='page' hint='Asking the data plane for the page…' />
  }
  return (
    <BuilderScreen
      key={`${theme.id}/${type}`}
      themeId={theme.id}
      pageType={type}
      initial={page.data.document}
      theme={paletteView(themeOf(theme.tokens, look))}
      ids={ids}
      search={search}
    />
  )
}
