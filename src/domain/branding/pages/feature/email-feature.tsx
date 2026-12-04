import { useState } from 'react'
import { useSearch } from '@tanstack/react-router'

import { useSaveSmtp, useSmtp } from '@/api/branding.api'
import { useBrandingScope } from '@/api/branding.themes'
import { toast } from '@/components/mockup/layer'
import { Skeleton } from '@/components/ui/skeleton'

import { smtpBadge, valuesFromSmtp } from '../../adapters/smtp'
import { DEFAULT_EMAIL_PROVIDER } from '../../data/providers'
import { parseEmailSearch } from '../../search'
import type { Schemas } from '@/api/api.client'
import { useSearchNav } from './use-search-nav'
import { EmailPage, type EmailValues } from '../ui/email-page'
import { messageOf } from './message'
import { QueryError } from './query-error'

const INITIAL: EmailValues = {
  host: 'smtp.acme-sante.fr',
  port: '587',
  username: 'autharie@acme-sante.fr',
  password: '••••••••••',
  token: '',
  accessKey: '',
  region: 'eu-west-3',
  from: 'Acme Santé <no-reply@acme-sante.fr>',
}

type EmailEditorProps = { initial: EmailValues; state: Schemas.SmtpState | null }

function EmailEditor({ initial, state }: EmailEditorProps) {
  const search = parseEmailSearch(useSearch({ strict: false }))
  const setSearch = useSearchNav()
  const [values, setValues] = useState(initial)
  const save = useSaveSmtp()
  const provider = search.provider ?? DEFAULT_EMAIL_PROVIDER

  const onSave = () => {
    if (provider !== 'SMTP') {
      toast('Saved')
      return
    }
    save.mutate(values, {
      onSuccess: () => toast('Saved'),
      onError: (error) => toast(messageOf(error)),
    })
  }

  return (
    <EmailPage
      provider={provider}
      values={values}
      onProvider={(next) =>
        setSearch({ provider: next === DEFAULT_EMAIL_PROVIDER ? undefined : next }, true)
      }
      onChange={(key, value) => setValues((v) => ({ ...v, [key]: value }))}
      onTest={() => toast('Test sent to nathael@acme-sante.fr')}
      onSave={onSave}
      saving={save.isPending}
      status={state ? smtpBadge(state) : null}
    />
  )
}

export function EmailFeature() {
  const scope = useBrandingScope()
  const { data, error, refetch } = useSmtp()
  if (scope.loading) return <Skeleton className='h-96 w-full' />
  if (!scope.realm) return <EmailEditor initial={INITIAL} state={null} />
  if (error && data === undefined)
    return <QueryError error={error} onRetry={() => void refetch()} />
  if (data === undefined) return <Skeleton className='h-96 w-full' />
  return (
    <EmailEditor
      key={data?.updated_at ?? 'none'}
      initial={valuesFromSmtp(data, INITIAL)}
      state={data?.state ?? null}
    />
  )
}
