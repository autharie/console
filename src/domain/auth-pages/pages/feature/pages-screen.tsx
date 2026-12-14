import { useEffect } from 'react'

import { useAuthPageList, useAuthTheme, usePublishTheme } from '@/api/auth-pages.api'
import { toast } from '@/components/mockup/layer'
import { Skeleton } from '@/components/ui/skeleton'
import { QueryError } from '@/domain/branding/pages/feature/query-error'
import { realmPath } from '@/lib/nav'

import { paletteView } from '../../adapters/theme'
import { PAGE_TYPES } from '../../data/page-types'
import { seedTree } from '../../model/seed'
import { allPagesReady, isCustomised, pageStatus } from '../../model/status'
import { PagesList } from '../ui/pages-list'
import { SavedThumb } from './saved-thumb'
import { publishTheme } from './publish'
import { useRealmIds } from './use-realm-ids'

export function AuthPagesScreen() {
  const ids = useRealmIds()
  const { data, error: themeError, refetch } = useAuthTheme()
  const list = useAuthPageList()
  const error = themeError ?? list.error
  const publish = usePublishTheme()
  const failure = data?.failure
  useEffect(() => {
    if (failure) toast(failure)
  }, [failure])
  if ((!data || !list.data) && error) {
    return (
      <QueryError
        error={error}
        onRetry={() => {
          void refetch()
          void list.refetch()
        }}
      />
    )
  }
  const pages = list.data
  if (!data || !pages) return <Skeleton className='h-96 w-full' />
  const cards = PAGE_TYPES.map((p) => ({
    id: p.id,
    tree: isCustomised(pages, p.id) ? null : seedTree(p.id),
    status: pageStatus(pages, p.id),
    saved: isCustomised(pages, p.id),
    dest: realmPath(ids.orgId, ids.deploymentId, ids.realmId, `branding/pages/${p.id}/edit`),
  }))
  const theme = paletteView(data.theme)
  return (
    <PagesList
      theme={theme}
      live={data.live}
      cards={cards}
      allReady={allPagesReady(pages)}
      renderSaved={(id) => <SavedThumb pageType={id} theme={theme} />}
      onPublish={() => publishTheme(publish.mutateAsync)}
    />
  )
}
