import { useState } from 'react'

import { Callout, Field } from '@/components/mockup'
import { DialogFrame, SheetFrame, closeDialog, closeLayer, toast } from '@/components/mockup/layer'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

import { slug } from '../../../lib/org-math'
import { FormInput, OptionCards } from '../../ui/form-parts'
import { SheetFooter } from '../../ui/sheet-footer'
import { sheetKey, useClearSheetOnClose } from '@/lib/sheet-param'
import { useCreateOrganisation } from '../use-create-organisation'

const PLANS = [
  { value: 'Starter', title: 'Starter', hint: '€49 per deployment' },
  { value: 'Business', title: 'Business', hint: '€390 per deployment' },
  { value: 'Enterprise', title: 'Enterprise', hint: 'Your own data plane' },
]

const addressHint = (name: string) => (
  <>
    Address: console.autharie.cloud/<span className='font-mono'>{slug(name) || 'name'}</span>
  </>
)

export function NewOrganisationSheet() {
  useClearSheetOnClose(sheetKey('neworg'))
  const { create, pending } = useCreateOrganisation()
  const [name, setName] = useState('')
  const [plan, setPlan] = useState('Starter')
  const [error, setError] = useState<string>()

  const submit = () => {
    const trimmed = name.trim()
    if (!trimmed) {
      setError('Give the organisation a name')
      toast('Check the highlighted fields')
      return
    }
    create(trimmed, closeLayer)
  }

  return (
    <SheetFrame
      title='Create organisation'
      footer={
        <SheetFooter confirmLabel='Create organisation' pending={pending} onConfirm={submit} />
      }
    >
      <FormInput
        label='Name'
        value={name}
        placeholder='Acme Research'
        hint={addressHint(name)}
        error={error}
        autoFocus
        onValueChange={(v) => {
          setName(v)
          setError(undefined)
        }}
      />
      <OptionCards label='Plan' options={PLANS} value={plan} onValueChange={setPlan} />
      <Callout tone='in' icon='info'>
        You become its owner. Invite your team once it exists.
      </Callout>
    </SheetFrame>
  )
}

export function CreateOrganisationDialog() {
  const { create, pending } = useCreateOrganisation()
  const [name, setName] = useState('')
  const [nameError, setNameError] = useState<string>()

  const submit = () => {
    if (pending) return
    const trimmed = name.trim()
    if (!trimmed) return setNameError('Give the organisation a name')
    create(trimmed, closeDialog)
  }

  return (
    <DialogFrame
      title='Create organisation'
      footer={
        <>
          <Button variant='ghost' onClick={closeDialog}>
            Cancel
          </Button>
          <Button variant='pri' disabled={pending} onClick={submit}>
            Create organisation
          </Button>
        </>
      }
    >
      <p className='m-0 mb-4 text-[13.5px] text-muted-foreground'>
        An organisation groups deployments, members and billing. You become its owner and can invite
        your team afterwards.
      </p>
      <Field label='Name' hint={addressHint(name)} error={nameError}>
        <Input
          aria-label='Name'
          autoComplete='off'
          spellCheck={false}
          placeholder='Acme Research'
          data-autofocus=''
          aria-invalid={nameError ? true : undefined}
          value={name}
          onChange={(e) => {
            setName(e.target.value)
            setNameError(undefined)
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault()
              submit()
            }
          }}
        />
      </Field>
    </DialogFrame>
  )
}
