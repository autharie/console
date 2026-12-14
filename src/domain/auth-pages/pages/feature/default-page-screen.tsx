import { useParams, useSearch } from '@tanstack/react-router'
import { useEffect } from 'react'

import { go } from '@/lib/nav'

import { paletteView } from '../../adapters/theme'
import { PAGE_TYPES, isPageTypeId } from '../../data/page-types'
import { seedTree } from '../../model/seed'
import { themeOf } from '../../model/themes'
import { DefaultPageView } from '../ui/default-page-view'
import { parseBuilderSearch } from './builder-search'
import { useLook } from './look-store'
import { defaultPagePath, defaultThemePath } from './theme-paths'
import { useRealmIds } from './use-realm-ids'

export function DefaultPageScreen() {
  const ids = useRealmIds()
  const look = useLook()
  const { pageType = '' } = useParams({ strict: false })
  const device = parseBuilderSearch(useSearch({ strict: false })).dev ?? 'desktop'
  const known = isPageTypeId(pageType)
  const { orgId, deploymentId, realmId } = ids
  useEffect(() => {
    if (!known) go(defaultThemePath({ orgId, deploymentId, realmId }), { replace: true })
  }, [known, orgId, deploymentId, realmId])
  const page = PAGE_TYPES.find((entry) => entry.id === pageType)
  if (!page) return null
  return (
    <DefaultPageView
      key={page.id}
      label={page.label}
      tree={seedTree(page.id)}
      theme={paletteView(themeOf({}, look))}
      device={device}
      backDest={defaultThemePath(ids)}
      onDevice={(next) => go(defaultPagePath(ids, page.id, next), { replace: true })}
    />
  )
}
