import { useState } from 'react'

import {
  useApplicationDetail,
  useDeleteApplication,
  useUpdateApplication,
} from '@/api/identity.api'
import { CopyButton, Field, Tag } from '@/components/mockup'
import { closeLayer, confirmDialog, toast } from '@/components/mockup/layer'
import { Button } from '@/components/ui/button'
import { useIssuer } from '@/api/deployment.api'

import { redirectValidator } from '../../../adapters/application-flow'
import {
  applicationChanges,
  editKind,
  hasChanges,
  isMachine,
  validateEditApplication,
} from '../../../adapters/application-form'
import { messageOf } from '../../../lib/errors'
import type { Application } from '@/domain/shared/types'

import { CodeBlock, Spacer, Subtle, SwitchBox, SwitchRow, TextField } from '../../ui/form'
import { reportErrors, useFields } from '../form-state'
import { useRealmIds } from '../hooks'
import { ListInput } from '../../ui/list-input'
import { ErrorNotice, SkeletonRows } from '../query-state'
import { SheetShell } from '../sheet-kit'
import { useOnPage, useSearchState } from '../url'
import { parseApplications } from '../search'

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
  const detail = useApplicationDetail(id)
  const remove = useDeleteApplication()
  const [editing, setEditing] = useState(false)
  const { deploymentId, realmId } = useRealmIds()
  const issuer = useIssuer(deploymentId, realmId)
  const [search, update] = useSearchState(parseApplications)
  const application = detail.data?.application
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
    toast('Rotating the secret is not available for this application yet.')
  }
  const enabled = detail.data?.enabled ?? true
  if (editing) {
    return (
      <EditApplicationSheet
        id={id}
        application={application}
        enabled={enabled}
        onDone={() => setEditing(false)}
      />
    )
  }
  const confirmDelete = () =>
    confirmDialog({
      title: `Delete ${application.name}?`,
      body: 'Its client ID and secret stop working and users can no longer sign in to it. This cannot be undone.',
      typeToConfirm: application.name,
      confirmLabel: 'Delete application',
      danger: true,
      onConfirm: async () => {
        try {
          await remove.mutateAsync({ id })
          closeLayer()
          toast(`${application.name} deleted`)
        } catch (error) {
          toast(messageOf(error))
        }
      },
    })
  const code = quickstart(issuer, application.clientId)[tab]
  return (
    <SheetShell
      sheetKey={`app:${id}`}
      title={
        <>
          {application.name} <Tag>{application.type}</Tag>
          {enabled ? null : <Tag tone='wa'>Disabled</Tag>}
        </>
      }
      footer={
        <>
          <Button variant='outlineDanger' disabled={remove.isPending} onClick={confirmDelete}>
            Delete application…
          </Button>
          <Button variant='ghost' onClick={rotate}>
            Rotate secret…
          </Button>
          <Spacer />
          <Button onClick={closeLayer}>Close</Button>
          <Button variant='pri' onClick={() => setEditing(true)}>
            Edit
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
            {isMachine(editKind(application.type, application.redirectUris))
              ? 'Not used by machine-to-machine applications.'
              : 'No redirect URI yet. Nobody can sign in until you add one.'}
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

type EditProps = {
  id: string
  application: Application
  enabled: boolean
  onDone: () => void
}

function EditApplicationSheet({ id, application, enabled, onDone }: EditProps) {
  const update = useUpdateApplication()
  const kind = editKind(application.type, application.redirectUris)
  const machine = isMachine(kind)
  const { values, set, errors, setErrors } = useFields({
    name: application.name,
    enabled,
  })
  const [redirects, setRedirects] = useState<string[]>([...application.redirectUris])

  const submit = async () => {
    if (
      reportErrors(
        validateEditApplication({ ...values, kind, redirects: redirects.join('\n') }),
        setErrors
      )
    )
      return
    const changes = applicationChanges(
      { name: application.name, enabled, redirectUris: application.redirectUris },
      {
        name: values.name,
        enabled: values.enabled,
        redirectUris: machine ? application.redirectUris : redirects,
      }
    )
    if (!hasChanges(changes)) {
      toast('Nothing changed')
      return
    }
    try {
      await update.mutateAsync({
        id,
        name: changes.name,
        enabled: changes.enabled,
        redirectUris: changes.redirectUris,
      })
      toast('Application updated')
      onDone()
    } catch (error) {
      toast(messageOf(error))
    }
  }

  return (
    <SheetShell
      sheetKey={`app:${id}`}
      title={`Edit ${application.name}`}
      footer={
        <>
          <Spacer />
          <Button variant='ghost' onClick={onDone}>
            Cancel
          </Button>
          <Button variant='pri' disabled={update.isPending} onClick={() => void submit()}>
            Save changes
          </Button>
        </>
      }
    >
      <TextField
        label='Name'
        value={values.name}
        error={errors.name}
        onChange={(v) => set('name', v)}
      />
      <Field label='Status'>
        <SwitchBox>
          <SwitchRow
            label='Enabled'
            sub='A disabled application cannot sign users in or request tokens.'
            checked={values.enabled}
            onChange={(checked) => set('enabled', checked)}
          />
        </SwitchBox>
      </Field>
      {machine ? null : (
        <ListInput
          title='Redirect URIs'
          addLabel='Add a redirect URI'
          placeholder={
            kind === 'native' ? 'com.example.app://oauth' : 'https://app.example.com/callback'
          }
          description='Up to 10. Saving replaces the current list. Leave it empty and nobody can sign in.'
          entries={redirects}
          onChange={setRedirects}
          validate={redirectValidator(kind)}
        />
      )}
    </SheetShell>
  )
}
