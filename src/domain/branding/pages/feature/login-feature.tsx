import { useState } from 'react'

import { useLoginSettings, useSaveLogin } from '@/api/branding.api'
import { toast } from '@/components/mockup/layer'
import { Skeleton } from '@/components/ui/skeleton'

import type { LoginSettings, LoginTheme } from '../../types'
import { LoginPage } from '../ui/login-page'
import { messageOf } from './message'
import { QueryError } from './query-error'

const kilobytes = (bytes: number) => Math.max(1, Math.round(bytes / 1024))

function LoginEditor({ saved }: { saved: LoginSettings }) {
  const [draft, setDraft] = useState(saved)
  const save = useSaveLogin()
  const patchTheme = (patch: Partial<LoginTheme>) =>
    setDraft((d) => ({ ...d, theme: { ...d.theme, ...patch } }))

  return (
    <LoginPage
      draft={draft}
      publishing={save.isPending}
      onColor={(color) => patchTheme({ color })}
      onBackground={(background) => patchTheme({ background })}
      onLayout={(layout) => patchTheme({ layout })}
      onTitle={(title) => patchTheme({ title })}
      onMethod={(key, on) => setDraft((d) => ({ ...d, methods: { ...d.methods, [key]: on } }))}
      onLogo={(file) =>
        setDraft((d) => ({ ...d, logo: `${file.name} · ${kilobytes(file.size)} KB` }))
      }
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
  const { data, error, refetch } = useLoginSettings()
  if (!data && error) return <QueryError error={error} onRetry={() => void refetch()} />
  if (!data) return <Skeleton className='h-96 w-full' />
  return <LoginEditor key={JSON.stringify(data)} saved={data} />
}
