import { useAuthPages, usePublishTheme } from '@/api/auth-pages.api'
import { realmPath } from '@/lib/nav'

import { PAGE_TYPES } from '../../data/page-types'
import { allPagesReady, pageStatus, treeOf } from '../../model/status'
import { PagesList } from '../ui/pages-list'
import { publishTheme } from './publish'
import { useRealmIds } from './use-realm-ids'

export function AuthPagesScreen() {
  const ids = useRealmIds()
  const { data } = useAuthPages()
  const publish = usePublishTheme()
  if (!data) return null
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
