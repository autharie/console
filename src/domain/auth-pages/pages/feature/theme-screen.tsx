import { useAuthPages, usePublishTheme, useUpdateTheme } from '@/api/auth-pages.api'
import { toast } from '@/components/mockup/layer'
import { realmPath } from '@/lib/nav'

import { MODE_SURFACES } from '../../data/theme'
import { treeOf } from '../../model/status'
import { ThemeView } from '../ui/theme-view'
import { publishTheme } from './publish'
import { useRealmIds } from './use-realm-ids'

export function ThemeScreen() {
  const ids = useRealmIds()
  const { data } = useAuthPages()
  const update = useUpdateTheme()
  const publish = usePublishTheme()
  if (!data) return null
  return (
    <ThemeView
      theme={data.theme}
      loginTree={treeOf(data, 'login')}
      pagesDest={realmPath(ids.orgId, ids.deploymentId, ids.realmId, 'branding/pages')}
      onPatch={(patch) => update.mutate(patch)}
      onMode={(mode) => update.mutate({ mode, ...MODE_SURFACES[mode] })}
      onDiscard={() => toast('Draft discarded')}
      onPublish={() => publishTheme(publish.mutateAsync)}
    />
  )
}
