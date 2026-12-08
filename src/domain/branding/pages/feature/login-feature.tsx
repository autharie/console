import { useState } from 'react'

import { useLoginTheme, useSaveLogin } from '@/api/branding.api'
import { toast } from '@/components/mockup/layer'
import { Skeleton } from '@/components/ui/skeleton'

import type { LoginTheme } from '../../types'
import { LoginPage } from '../ui/login-page'
import { messageOf } from './message'
import { QueryError } from './query-error'

function LoginEditor({ saved }: { saved: LoginTheme }) {
  const [draft, setDraft] = useState(saved)
  const save = useSaveLogin()

  return (
    <LoginPage
      draft={draft}
      publishing={save.isPending}
      onColor={(color) => setDraft((d) => ({ ...d, color }))}
      onBackground={(background) => setDraft((d) => ({ ...d, background }))}
      onDiscard={() => {
        setDraft(saved)
        toast('Draft discarded')
      }}
      onPublish={() =>
        save.mutate(draft, {
          onSuccess: () => toast('Published to auth.acme-sante.fr'),
          onError: (error) => toast(messageOf(error)),
        })
      }
    />
  )
}

export function LoginFeature() {
  const { data, error, refetch } = useLoginTheme()
  if (!data && error) return <QueryError error={error} onRetry={() => void refetch()} />
  if (!data) return <Skeleton className='h-96 w-full' />
  return <LoginEditor key={JSON.stringify(data)} saved={data} />
}
