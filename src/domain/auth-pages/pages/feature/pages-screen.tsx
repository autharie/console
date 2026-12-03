import { useEffect } from 'react'

import { useAuthPages, usePublishTheme } from '@/api/auth-pages.api'
import { toast } from '@/components/mockup/layer'
import { Skeleton } from '@/components/ui/skeleton'
import { QueryError } from '@/domain/branding/pages/feature/query-error'
import { realmPath } from '@/lib/nav'

import { PAGE_TYPES } from '../../data/page-types'
import { allPagesReady, pageStatus, treeOf } from '../../model/status'
import { PagesList } from '../ui/pages-list'
import { publishTheme } from './publish'
import { useRealmIds } from './use-realm-ids'

export function AuthPagesScreen() {
  const ids = useRealmIds()
  const { data, error, refetch } = useAuthPages()
  const publish = usePublishTheme()
  const failure = data?.failure
  useEffect(() => {
    if (failure) toast(failure)
  }, [failure])
  if (!data && error) return <QueryError error={error} onRetry={() => void refetch()} />
  if (!data) return <Skeleton className='h-96 w-full' />
  const cards = PAGE_TYPES.map((p) => ({
    id: p.id,
    tree: treeOf(data, p.id),
    status: pageStatus(data, p.id),
    dest: realmPath(ids.orgId, ids.deploymentId, ids.realmId, `branding/pages/${p.id}/edit`),
  }))
  return (
    <PagesList
      theme={data.theme}
      live={data.live}
      cards={cards}
      allReady={allPagesReady(data)}
      onPublish={() => publishTheme(publish.mutateAsync)}
    />
  )
}
