import { useState } from 'react'

import { useAddOrganisation, useOrganisations } from '@/api/shared.api'
import { useAddProfile } from '@/api/organisation.api'
import { Box, Callout, Field } from '@/components/mockup'
import { DialogFrame, SheetFrame, closeDialog, closeLayer, toast } from '@/components/mockup/layer'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { go, orgPath } from '@/lib/nav'

import { ORG_QUESTIONS } from '../../../data/org-fixtures'
import { initialsOf, slug } from '../../../lib/org-math'
import { toChoices } from '../../../lib/choices'
import { FormInput, OptionCards, SelectInput } from '../../ui/form-parts'
import { SheetFooter } from '../../ui/sheet-footer'
import { sheetKey, useClearSheetOnClose } from '../use-sheet-param'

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

function useCreateOrganisation() {
  const add = useAddOrganisation()
  return (name: string, plan: string, after: () => void) => {
    const id = crypto.randomUUID()
    add.mutate(
      { id, name, initials: initialsOf(name), plan },
      {
        onSuccess: () => {
          after()
          go(orgPath(id, 'overview'))
          toast(`${name} created`)
        },
      }
    )
  }
}

export function NewOrganisationSheet() {
  useClearSheetOnClose(sheetKey('neworg'))
  const create = useCreateOrganisation()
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
    create(trimmed, plan, closeLayer)
  }

  return (
    <SheetFrame
      title='Create organisation'
      footer={<SheetFooter confirmLabel='Create organisation' onConfirm={submit} />}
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
  const create = useCreateOrganisation()
  const addProfile = useAddProfile()
  const organisations = useOrganisations().data ?? []
  const [name, setName] = useState('')
  const [answers, setAnswers] = useState<Record<string, string>>({})
  const [nameError, setNameError] = useState<string>()
  const [answerErrors, setAnswerErrors] = useState<Record<string, string>>({})
  const ready = ORG_QUESTIONS.every((q) => answers[q.key])

  const submit = () => {
    const trimmed = name.trim()
    if (!trimmed) return setNameError('Give the organisation a name')
    if (organisations.some((o) => o.name.toLowerCase() === trimmed.toLowerCase())) {
      return setNameError('An organisation with this name already exists')
    }
    const missing = Object.fromEntries(
      ORG_QUESTIONS.filter((q) => !answers[q.key]).map((q) => [q.key, 'Choose an answer'])
    )
    setAnswerErrors(missing)
    if (Object.keys(missing).length) return
    addProfile.mutate({
      organisation: trimmed,
      role: answers.role,
      industry: answers.industry,
      why: answers.why,
    })
    create(trimmed, '', closeDialog)
  }

  return (
    <DialogFrame
      title='Create organisation'
      footer={
        <>
          <Button variant='ghost' onClick={closeDialog}>
            Cancel
          </Button>
          <Button variant='pri' disabled={!ready} onClick={submit}>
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
      <div className='mt-1 mb-2'>
        <Box>
          <div className='grid gap-3 p-4'>
            <div className='grid gap-0.5'>
              <span className='text-[13px] font-medium'>A few questions about you</span>
              <span className='text-[12.5px] text-subtle'>
                All three are required. They help us set you up, and nothing is shared outside
                Autharie.
              </span>
            </div>
            {ORG_QUESTIONS.map((q) => (
              <div key={q.key} className='grid gap-1.5'>
                <span className='text-[13px] font-medium'>
                  {q.label} <span className='font-normal text-subtle'>· required</span>
                </span>
                <SelectInput
                  label={q.label}
                  value={answers[q.key] ?? ''}
                  choices={toChoices(q.options)}
                  placeholder='Choose…'
                  invalid={Boolean(answerErrors[q.key])}
                  contentClassName='z-[80]'
                  onValueChange={(v) => {
                    setAnswers((c) => ({ ...c, [q.key]: v }))
                    setAnswerErrors((c) => ({ ...c, [q.key]: '' }))
                  }}
                />
                {answerErrors[q.key] ? (
                  <span role='alert' className='text-[12.5px] text-er'>
                    {answerErrors[q.key]}
                  </span>
                ) : null}
              </div>
            ))}
          </div>
        </Box>
      </div>
    </DialogFrame>
  )
}
