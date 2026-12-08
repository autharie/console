import { useState } from 'react'

import { createApplication, useApplicationDetail, useCreatedApplication } from '@/api/identity.api'
import { Callout, CopyButton, Field, Tag } from '@/components/mockup'
import {
  closeLayer,
  confirmDialog,
  infoDialog,
  openSheetByKey,
  toast,
} from '@/components/mockup/layer'
import { Button } from '@/components/ui/button'
import { useIssuer } from '@/api/deployment.api'

import { APPLICATION_KIND_OPTIONS } from '../../../data/constants'
import { isRedirectUri, randomToken } from '../../../lib/text'
import type { ApplicationKind } from '../../../types'
import { CodeBlock, OptionCards, Spacer, Subtle, TextField } from '../../ui/form'
import { useRealmIds } from '../hooks'
import { ErrorNotice, SkeletonRows } from '../query-state'
import { checkRules, reportErrors, useFields } from '../form-state'
import { SheetShell, SubmitFooter } from '../sheet-kit'
import { useOnPage, useSearchState } from '../url'
import { parseApplications } from '../search'

export function NewApplicationSheet() {
  const { values, set, errors, setErrors } = useFields({
    kind: 'spa' as ApplicationKind,
    name: '',
    uri: '',
  })
  const [pending, setPending] = useState(false)
  const machine = values.kind === 'm2m' || values.kind === 'mcp'

  const submit = async () => {
    const found = checkRules([
      { key: 'name', value: values.name, message: 'Give the application a name' },
      ...(machine
        ? []
        : [
            {
              key: 'uri',
              value: values.uri,
              message: 'Enter a URI like https://app.example.com/callback',
              test: isRedirectUri,
            },
          ]),
    ])
    if (reportErrors(found, setErrors)) return
    setPending(true)
    const application = await createApplication({
      name: values.name,
      kind: values.kind,
      uri: values.uri,
    })
    setPending(false)
    openSheetByKey(`app:${application.id}`)
    toast(`${application.name} created. Copy the client ID into your app.`)
  }

  return (
    <SheetShell
      sheetKey='newapp'
      title='New application'
      footer={<SubmitFooter label='Create application' onSubmit={submit} disabled={pending} />}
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
        <TextField
          label='Redirect URI'
          placeholder={
            values.kind === 'native'
              ? 'fr.acmesante.app://oauth'
              : 'https://app.acme-sante.fr/callback'
          }
          hint='Where users land after signing in. You can add more later.'
          value={values.uri}
          error={errors.uri}
          onChange={(v) => set('uri', v)}
        />
      )}
    </SheetShell>
  )
}

function CloseOnly() {
  return (
    <>
      <Spacer />
      <Button onClick={closeLayer}>Close</Button>
    </>
  )
}

type Segment = string | { k: string } | { s: string }

const quickstart = (
  issuer: string,
  clientId: string
): Record<'js' | 'rust' | 'curl', Segment[]> => ({
  js: [
    { k: 'import' },
    ' { createAuth } ',
    { k: 'from' },
    ' ',
    { s: "'@autharie/web'" },
    '\n\n',
    { k: 'const' },
    ' auth = createAuth({\n  issuer: ',
    { s: `'${issuer}'` },
    ',\n  clientId: ',
    { s: `'${clientId}'` },
    ',\n})\n',
    { k: 'await' },
    ' auth.signIn()',
  ],
  rust: [
    { k: 'let' },
    ' client = autharie::Client::discover(\n    ',
    { s: `"${issuer}"` },
    ',\n    ',
    { s: `"${clientId}"` },
    ',\n).',
    { k: 'await' },
    '?;',
  ],
  curl: [
    `curl ${issuer}/protocol/openid-connect/token \\\n  -d grant_type=client_credentials \\\n  -d client_id=${clientId} \\\n  -d client_secret=$CLIENT_SECRET`,
  ],
})

const CODE_TABS = [
  ['js', 'JavaScript'],
  ['rust', 'Rust'],
  ['curl', 'cURL'],
] as const

export function ApplicationSheet({ id }: { id: string }) {
  const { application: created, ready } = useCreatedApplication(id)
  const detail = useApplicationDetail(ready && !created ? id : '')
  const { deploymentId, realmId } = useRealmIds()
  const issuer = useIssuer(deploymentId, realmId)
  const [search, update] = useSearchState(parseApplications)
  const application = created ?? detail.data?.application
  const onApplications = useOnPage('applications')
  const [localTab, setLocalTab] = useState(search.code ?? 'js')
  const tab = onApplications ? (search.code ?? 'js') : localTab
  if (!application) {
    return (
      <SheetShell sheetKey={`app:${id}`} title='Application' footer={<CloseOnly />}>
        {detail.error ? (
          <ErrorNotice error={detail.error} retry={() => void detail.refetch()} />
        ) : (
          <>
            <SkeletonRows />
            <Subtle>Asking the data plane for this application…</Subtle>
          </>
        )}
      </SheetShell>
    )
  }
  const rotate = () => {
    if (!created) {
      toast('Rotating the secret is not available for this application yet.')
      return
    }
    confirmDialog({
      title: 'Rotate the client secret?',
      body: `A new secret is created for ${application.name}. The old one keeps working for 24 hours, so you have time to deploy the new one.`,
      confirmLabel: 'Rotate secret',
      onConfirm: () =>
        infoDialog(
          'New client secret',
          <SecretNotice name={application.name} secret={`cs_${randomToken(32)}`} />
        ),
    })
  }
  const code = quickstart(issuer, application.clientId)[tab]
  return (
    <SheetShell
      sheetKey={`app:${id}`}
      title={
        <>
          {application.name} <Tag>{application.type}</Tag>
        </>
      }
      footer={
        <>
          <Button variant='ghost' onClick={rotate}>
            Rotate secret…
          </Button>
          <Spacer />
          <Button onClick={closeLayer}>Close</Button>
          <Button variant='pri' onClick={() => toast('Saved')}>
            Save
          </Button>
        </>
      }
    >
      <Field label='Client ID'>
        <div>
          <CopyButton value={application.clientId} strong onCopied={() => toast('Copied')} />
        </div>
      </Field>
      <Field label='Redirect URIs'>
        {application.redirectUris.length ? (
          <div className='rounded-lg border border-border bg-background'>
            {application.redirectUris.map((uri) => (
              <div
                key={uri}
                className='flex items-center gap-4 border-b border-border px-3 py-2 last:border-b-0'
              >
                <span className='flex-1 font-mono text-[12.5px] [overflow-wrap:anywhere]'>
                  {uri}
                </span>
                {uri.startsWith('http://') ? <Tag tone='wa'>Not HTTPS</Tag> : null}
              </div>
            ))}
          </div>
        ) : (
          <span className='text-[13px] text-subtle'>
            Not used by machine-to-machine applications.
          </span>
        )}
      </Field>
      <Field label='Quickstart'>
        <div>
          <div className='flex gap-1 rounded-t-md border border-border px-2'>
            {CODE_TABS.map(([key, label]) => (
              <button
                key={key}
                type='button'
                onClick={() => {
                  setLocalTab(key)
                  if (onApplications)
                    update({ code: key === 'js' ? undefined : key }, { replace: true })
                }}
                className={
                  tab === key
                    ? '-mb-px h-9 cursor-pointer border-0 border-b-2 border-brand bg-transparent px-2 text-[13px] font-medium text-brand'
                    : '-mb-px h-9 cursor-pointer border-0 border-b-2 border-transparent bg-transparent px-2 text-[13px] font-medium text-muted-foreground'
                }
              >
                {label}
              </button>
            ))}
          </div>
          <CodeBlock flat>
            {code.map((segment, i) =>
              typeof segment === 'string' ? (
                segment
              ) : 'k' in segment ? (
                <span key={i} className='text-brand'>
                  {segment.k}
                </span>
              ) : (
                <span key={i} className='text-ok'>
                  {segment.s}
                </span>
              )
            )}
          </CodeBlock>
        </div>
      </Field>
    </SheetShell>
  )
}

export function SecretNotice({ name, secret }: { name: string; secret: string }) {
  return (
    <>
      <p className='m-0 mb-4 text-[13.5px] text-muted-foreground'>
        Shown once. Update {name} before Dec 3, 09:56.
      </p>
      <CopyButton value={secret} strong onCopied={() => toast('Copied')} />
    </>
  )
}
