import { useEffect } from 'react'

import {
  useAuthPageDoc,
  useAuthTheme,
  useDiscardTheme,
  usePublishTheme,
  useUpdateTheme,
} from '@/api/auth-pages.api'
import { useDeployment } from '@/api/deployment.api'
import { toast } from '@/components/mockup/layer'
import { Skeleton } from '@/components/ui/skeleton'
import { QueryError } from '@/domain/branding/pages/feature/query-error'
import { realmPath } from '@/lib/nav'

import { isOlderVersion, DARK_PALETTE_MIN_VERSION } from '../../adapters/version'
import { seedTree } from '../../model/seed'
import { ThemeView } from '../ui/theme-view'
import { publishTheme } from './publish'
import { useRealmIds } from './use-realm-ids'

export function ThemeScreen() {
  const ids = useRealmIds()
  const deployment = useDeployment(ids.deploymentId)
  const login = useAuthPageDoc('login')
  const { data, error, refetch } = useAuthTheme()
  const update = useUpdateTheme()
  const publish = usePublishTheme()
  const discard = useDiscardTheme()
  const failure = data?.failure
  useEffect(() => {
    if (failure) toast(failure)
  }, [failure])
  if (!data && error) return <QueryError error={error} onRetry={() => void refetch()} />
  if (!data) return <Skeleton className='h-96 w-full' />
  return (
    <ThemeView
      theme={data.theme}
      loginTree={login.data?.document.tree ?? seedTree('login')}
      pagesDest={realmPath(ids.orgId, ids.deploymentId, ids.realmId, 'branding/pages')}
      darkUnsupportedBy={
        isOlderVersion(deployment?.version, DARK_PALETTE_MIN_VERSION)
          ? deployment?.version
          : undefined
      }
      onPatch={(patch) => update.mutate(patch)}
      onMode={(mode) => update.mutate({ mode })}
      onDiscard={() => {
        discard.mutate(undefined, { onSuccess: () => toast('Draft discarded') })
      }}
      onPublish={() => publishTheme(publish.mutateAsync)}
    />
  )
}
