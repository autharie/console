import { useState } from 'react'

import { useConnectProvider, useCredentials } from '@/api/organisation.api'
import {
  Box,
  Callout,
  CopyButton,
  Field,
  RowList,
  SectionTitle,
  StatusDot,
} from '@/components/mockup'
import { SheetFrame, closeLayer, confirmByKey, toast } from '@/components/mockup/layer'
import { Button } from '@/components/ui/button'

import { scalewayRequest } from '../../../adapters/credential'
import { CLOUD_FIELDS, CLOUD_REGIONS, PROVIDERS } from '../../../data/providers'
import type { ProviderKey } from '../../../types'
import { toChoices } from '../../../lib/choices'
import { FormInput, FormSelect } from '../../ui/form-parts'
import { CloseOnlyFooter, SheetFooter } from '../../ui/sheet-footer'
import { sheetKey, useClearSheetOnClose } from '@/lib/sheet-param'
import { toastError } from '../toast-error'
import { useOrgId } from '../use-org-id'

export function CloudSheet({ provider }: { provider: ProviderKey }) {
  useClearSheetOnClose(sheetKey('cloud', provider))
  const orgId = useOrgId()
  const connect = useConnectProvider()
  const info = PROVIDERS.find((p) => p.key === provider)
  const fields = CLOUD_FIELDS[provider]
  const [values, setValues] = useState<Record<string, string>>({})
  const [region, setRegion] = useState(CLOUD_REGIONS[provider][0])
  const [errors, setErrors] = useState<Record<string, string>>({})

  const submit = () => {
    if (connect.isPending) return
    const missing = Object.fromEntries(
      fields.filter((f) => !values[f.key]?.trim()).map((f) => [f.key, 'Required'])
    )
    setErrors(missing)
    if (Object.keys(missing).length) {
      toast('Check the highlighted fields')
      return
    }
    connect.mutate(
      { orgId, body: scalewayRequest(values) },
      {
        onSuccess: () => {
          closeLayer()
          toast(`${info?.name} connected`)
        },
        onError: toastError,
      }
    )
  }

  return (
    <SheetFrame
      title={`Connect ${info?.name ?? provider}`}
      footer={
        <SheetFooter
          confirmLabel='Test and connect'
          pending={connect.isPending}
          onConfirm={submit}
        />
      }
    >
      {provider === 'AWS' ? (
        <>
          <ol className='m-0 mb-4 grid list-decimal gap-1.5 pl-[18px] text-[13.5px] text-muted-foreground'>
            <li>Create an IAM role that trusts Autharie's account with the external ID below.</li>
            <li>
              Attach the policy <span className='font-mono'>AutharieDataPlane</span>.
            </li>
            <li>Paste the role ARN here.</li>
          </ol>
          <Field label='External ID'>
            <div>
              <CopyButton
                value='autharie-acme-sante-7f3k'
                strong
                onCopied={() => toast('Copied')}
              />
            </div>
          </Field>
        </>
      ) : null}
      {fields.map((f) => (
        <FormInput
          key={f.key}
          label={f.label}
          type={f.secret ? 'password' : undefined}
          placeholder={f.placeholder}
          value={values[f.key] ?? ''}
          error={errors[f.key]}
          onValueChange={(v) => {
            setValues((c) => ({ ...c, [f.key]: v }))
            setErrors((c) => ({ ...c, [f.key]: '' }))
          }}
        />
      ))}
      {provider === 'SCW' ? null : (
        <FormSelect
          label='Default region'
          value={region}
          choices={toChoices(CLOUD_REGIONS[provider])}
          onValueChange={setRegion}
        />
      )}
      <Callout tone='in' icon='info'>
        We check the credentials can create a Kubernetes cluster. Secrets are encrypted and never
        shown again.
      </Callout>
    </SheetFrame>
  )
}

export function CredentialSheet({ id }: { id: string }) {
  useClearSheetOnClose(sheetKey('cred', id))
  const orgId = useOrgId()
  const credential = useCredentials(orgId).data?.find((c) => c.id === id)
  if (!credential) return <SheetFrame title='Credential' />
  const provider = PROVIDERS.find((p) => p.key === credential.provider)

  return (
    <SheetFrame
      title={credential.name}
      footer={
        <CloseOnlyFooter
          left={
            <>
              <Button variant='outlineDanger' onClick={() => confirmByKey(`rmcred:${id}`)}>
                Remove
              </Button>
              <Button variant='ghost' onClick={() => toast('Key rotation is not available yet')}>
                Rotate keys
              </Button>
            </>
          }
        />
      }
    >
      <Box>
        <RowList
          rows={[
            { label: 'Provider', value: provider?.name ?? credential.provider },
            { label: 'Region', value: credential.region },
            { label: 'Status', value: <StatusDot tone='ok'>Valid</StatusDot> },
            { label: 'Last checked', value: credential.lastChecked },
            { label: 'Created', value: credential.created ?? '—' },
          ]}
        />
      </Box>
      <SectionTitle title='What Autharie can do with it' />
      <ul className='m-0 mb-5 grid list-none gap-2 p-0 text-[13.5px]'>
        <li>Create and delete Kubernetes clusters</li>
        <li>Create block storage and load balancers</li>
        <li>Read the bill of these resources</li>
      </ul>
    </SheetFrame>
  )
}
