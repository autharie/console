import { useState } from 'react'

import { useAddToken } from '@/api/organisation.api'
import { CopyButton } from '@/components/mockup'
import { SheetFrame, closeLayer, infoDialog, toast } from '@/components/mockup/layer'

import { TOKEN_EXPIRY_LABELS } from '../../../data/org-fixtures'
import type { TokenExpiry } from '../../../types'
import { FormInput, FormSelect, OptionCards } from '../../ui/form-parts'
import { SheetFooter } from '../../ui/sheet-footer'
import { sheetKey, useClearSheetOnClose } from '@/lib/sheet-param'
import { useOrgId } from '../use-org-id'

const ROLES = ['Admin', 'Developer', 'Viewer'].map((r) => ({ value: r, title: r }))

const isExpiry = (value: string): value is TokenExpiry =>
  TOKEN_EXPIRY_LABELS.some((e) => e.value === value)

export function NewTokenSheet() {
  useClearSheetOnClose(sheetKey('newtoken'))
  const orgId = useOrgId()
  const add = useAddToken()
  const [name, setName] = useState('')
  const [role, setRole] = useState('Developer')
  const [expiry, setExpiry] = useState<TokenExpiry>('90')
  const [error, setError] = useState<string>()

  const submit = () => {
    if (add.isPending) return
    const trimmed = name.trim()
    if (!trimmed) {
      setError('Give the token a name')
      toast('Check the highlighted fields')
      return
    }
    add.mutate(
      { orgId, name: trimmed, role, expiry },
      {
        onSuccess: ({ secret }) => {
          closeLayer()
          infoDialog(
            'Copy your token now',
            <>
              <p className='m-0 mb-3 text-[13.5px] text-muted-foreground'>
                It is shown once. Put it in your CI secrets.
              </p>
              <CopyButton value={secret} strong onCopied={() => toast('Copied')} />
            </>
          )
        },
      }
    )
  }

  return (
    <SheetFrame
      title='Create API token'
      footer={
        <SheetFooter confirmLabel='Create token' pending={add.isPending} onConfirm={submit} />
      }
    >
      <FormInput
        label='Name'
        value={name}
        placeholder='ci-deploy'
        hint='Say where it is used, so you know what breaks if you revoke it.'
        error={error}
        onValueChange={(v) => {
          setName(v)
          setError(undefined)
        }}
      />
      <OptionCards label='Role' options={ROLES} value={role} onValueChange={setRole} />
      <FormSelect
        label='Expires'
        value={expiry}
        choices={TOKEN_EXPIRY_LABELS.map((e) => ({ value: e.value, label: e.label }))}
        onValueChange={(v) => isExpiry(v) && setExpiry(v)}
      />
    </SheetFrame>
  )
}
