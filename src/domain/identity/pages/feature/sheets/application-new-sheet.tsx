import { useState } from 'react'

import { useCreateApplication } from '@/api/identity.api'
import { Box, Callout, CopyButton, RowList } from '@/components/mockup'
import { closeLayer, openSheetByKey, toast } from '@/components/mockup/layer'
import { Button } from '@/components/ui/button'

import {
  APPLICATION_KIND_OPTIONS,
  isConfidential,
  isMachine,
  splitLines,
  validateNewApplication,
  type ApplicationKind,
} from '../../../adapters/application-form'
import type { ApplicationCreated } from '../../../adapters/iam-result'
import { messageOf } from '../../../lib/errors'
import { OptionCards, Spacer, TextAreaField, TextField } from '../../ui/form'
import { reportErrors, useFields } from '../form-state'
import { SheetShell, SubmitFooter } from '../sheet-kit'

const REDIRECT_PLACEHOLDER: Record<ApplicationKind, string> = {
  spa: 'https://app.example.com/callback',
  web: 'https://app.example.com/callback',
  native: 'com.example.app://oauth',
  m2m: '',
}

type Created = ApplicationCreated & { name: string; kind: ApplicationKind }

export function NewApplicationSheet() {
  const create = useCreateApplication()
  const [created, setCreated] = useState<Created | null>(null)
  const { values, set, errors, setErrors } = useFields({
    kind: 'spa' as ApplicationKind,
    name: '',
    redirects: '',
    origins: '',
  })
  const machine = isMachine(values.kind)

  const submit = async () => {
    if (reportErrors(validateNewApplication(values), setErrors)) return
    try {
      const result = await create.mutateAsync({
        name: values.name,
        kind: values.kind,
        redirectUris: splitLines(values.redirects),
        webOrigins: splitLines(values.origins),
      })
      setCreated({ ...result, name: values.name.trim(), kind: values.kind })
    } catch (error) {
      toast(messageOf(error))
    }
  }

  if (created) return <CreatedApplication created={created} />

  return (
    <SheetShell
      sheetKey='newapp'
      title='New application'
      footer={
        <SubmitFooter label='Create application' onSubmit={submit} disabled={create.isPending} />
      }
    >
      <OptionCards
        label='Type'
        value={values.kind}
        options={APPLICATION_KIND_OPTIONS}
        onChange={(kind) => set('kind', kind)}
      />
      <TextField
        label='Name'
        placeholder='Patient portal'
        value={values.name}
        error={errors.name}
        onChange={(v) => set('name', v)}
      />
      {machine ? (
        <Callout tone='neutral' icon='info'>
          No redirect: this application gets tokens with its client ID and secret.
        </Callout>
      ) : (
        <>
          <TextAreaField
            label='Redirect URIs'
            placeholder={REDIRECT_PLACEHOLDER[values.kind]}
            hint='One per line, up to 10. Where users land after signing in.'
            value={values.redirects}
            error={errors.redirects}
            onChange={(v) => set('redirects', v)}
          />
          <TextAreaField
            label='Web origins'
            placeholder='https://app.example.com'
            hint='Optional. One per line, up to 10. Origins allowed to call the token endpoint from a browser.'
            rows={2}
            value={values.origins}
            error={errors.origins}
            onChange={(v) => set('origins', v)}
          />
        </>
      )}
    </SheetShell>
  )
}

function CreatedApplication({ created }: { created: Created }) {
  const secret = created.clientSecret
  return (
    <SheetShell
      sheetKey='newapp'
      title='Application created'
      footer={
        <>
          <Spacer />
          <Button onClick={closeLayer}>Close</Button>
          <Button variant='pri' onClick={() => openSheetByKey(`app:${created.id}`)}>
            Open application
          </Button>
        </>
      }
    >
      <p className='m-0 mb-4 text-[13.5px] text-muted-foreground'>
        {created.name} is ready. Copy the client ID into your app.
      </p>
      <Box>
        <RowList
          rows={[
            {
              label: 'Client ID',
              value: (
                <CopyButton value={created.clientId} strong onCopied={() => toast('Copied')} />
              ),
            },
            ...(secret
              ? [
                  {
                    label: 'Client secret',
                    value: <CopyButton value={secret} strong onCopied={() => toast('Copied')} />,
                  },
                ]
              : []),
          ]}
        />
      </Box>
      {secret ? (
        <Callout tone='wa' icon='tri' className='mt-4'>
          Copy the client secret now. You will not see it again: it is not stored in this console
          and cannot be shown a second time. Keep it on your server only.
        </Callout>
      ) : isConfidential(created.kind) ? null : (
        <p className='m-0 mt-4 text-[13px] text-subtle'>
          This application has no client secret. It signs users in with PKCE.
        </p>
      )}
    </SheetShell>
  )
}
