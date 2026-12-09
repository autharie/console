import { useEffect, useState } from 'react'

import { useCreateApiToken, useCustomRoles } from '@/api/organisation.api'
import { isApiError } from '@/api/http'
import { Callout, CopyButton, Field } from '@/components/mockup'
import { SheetFrame, toast } from '@/components/mockup/layer'
import { Input } from '@/components/ui/input'
import { sheetKey, useClearSheetOnClose } from '@/lib/sheet-param'

import {
  EXPIRY_CHOICES,
  expiryDays,
  isTokenExpiry,
  type TokenExpiry,
} from '../../../adapters/api-token'
import { takeSecret, watchSecrets } from '../../../adapters/pending-secret'
import { FormInput, FormSelect } from '../../ui/form-parts'
import { CloseOnlyFooter, SheetFooter } from '../../ui/sheet-footer'
import { toastError } from '../toast-error'
import { useOrgId } from '../use-org-id'

export function NewTokenSheet() {
  useClearSheetOnClose(sheetKey('newtoken'))
  const orgId = useOrgId()
  const roles = useCustomRoles(orgId).data ?? []
  const create = useCreateApiToken()
  const { reset } = create
  const [name, setName] = useState('')
  const [roleId, setRoleId] = useState('')
  const [expiry, setExpiry] = useState<TokenExpiry>('90')
  const [error, setError] = useState<string>()
  const [secret, setSecret] = useState<string | undefined>(() => takeSecret(orgId))

  useEffect(() => reset, [reset])
  useEffect(() => watchSecrets(), [])

  const selectedRole = roleId || roles[0]?.id || ''

  const submit = () => {
    if (create.isPending) return
    const trimmed = name.trim()
    if (!trimmed) {
      setError('Give the token a name')
      toast('Check the highlighted fields')
      return
    }
    if (!selectedRole) {
      setError('Pick a role')
      return
    }
    create.mutate(
      { orgId, name: trimmed, roleId: selectedRole, expiresInDays: expiryDays(expiry) },
      {
        onSuccess: () => setSecret(takeSecret(orgId)),
        onError: (e) => {
          if (isApiError(e) && (e.status === 409 || e.status === 400)) setError(e.message)
          else toastError(e)
        },
      }
    )
  }

  if (secret !== undefined)
    return (
      <SheetFrame title='Token created' footer={<CloseOnlyFooter />}>
        <Callout tone='wa' icon='alert'>
          This token will not be shown again. Copy it now and keep it somewhere safe.
        </Callout>
        <Field label='Token'>
          <div className='flex items-center gap-2 rounded-md border border-border bg-surface px-3 py-2'>
            <Input
              readOnly
              aria-label='Token'
              value={secret}
              onFocus={(e) => e.currentTarget.select()}
              className='font-mono'
            />
            <CopyButton value={secret} label='Copy' onCopied={() => toast('Copied')} />
          </div>
        </Field>
      </SheetFrame>
    )

  return (
    <SheetFrame
      title='New API token'
      footer={
        <SheetFooter confirmLabel='Create token' pending={create.isPending} onConfirm={submit} />
      }
    >
      <FormInput
        label='Name'
        value={name}
        placeholder='ci-deploy'
        maxLength={64}
        hint='Say where it is used, so you know what breaks if you revoke it.'
        error={error}
        onValueChange={(v) => {
          setName(v)
          setError(undefined)
        }}
      />
      <FormSelect
        label='Role'
        value={selectedRole}
        placeholder='Pick a role'
        choices={roles.map((r) => ({ value: r.id, label: r.name }))}
        onValueChange={setRoleId}
      />
      <FormSelect
        label='Expires'
        value={expiry}
        choices={EXPIRY_CHOICES.map((e) => ({ value: e.value, label: e.label }))}
        onValueChange={(v) => isTokenExpiry(v) && setExpiry(v)}
      />
    </SheetFrame>
  )
}
