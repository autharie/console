import { useEffect } from 'react'

import {
  useAuthTheme,
  useDiscardTheme,
  usePublishTheme,
  useUpdateTheme,
} from '@/api/auth-pages.api'
import { toast } from '@/components/mockup/layer'
import { Skeleton } from '@/components/ui/skeleton'
import { QueryError } from '@/domain/branding/pages/feature/query-error'

import { MODE_SURFACES } from '../../data/theme'
import { loginPreviewTree } from '../../model/seed'
import { ThemeView } from '../ui/theme-view'
import { publishTheme } from './publish'

export function ThemeScreen() {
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
      loginTree={loginPreviewTree()}
      onPatch={(patch) => update.mutate(patch)}
      onMode={(mode) => update.mutate({ mode, ...MODE_SURFACES[mode] })}
      onDiscard={() => {
        discard.mutate(undefined, { onSuccess: () => toast('Draft discarded') })
      }}
      onPublish={() => publishTheme(publish.mutateAsync)}
    />
  )
}
