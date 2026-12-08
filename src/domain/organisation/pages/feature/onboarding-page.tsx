import { useState } from 'react'

import { Field } from '@/components/mockup'
import { Input } from '@/components/ui/input'
import { signOut } from '@/lib/auth'

import { slug } from '../../lib/org-math'
import { OnboardingStepper } from '../ui/onboarding-stepper'
import { useCreateOrganisation } from './use-create-organisation'

const STEPS = [
  {
    title: 'Name',
    description: 'An organisation groups deployments, members and billing. You become its owner.',
  },
] as const

export function OnboardingPage() {
  const { create, pending } = useCreateOrganisation()
  const [name, setName] = useState('')
  const [error, setError] = useState<string>()

  const submit = () => {
    if (pending) return
    const trimmed = name.trim()
    if (!trimmed) return setError('Give the organisation a name')
    create(trimmed, () => undefined)
  }

  return (
    <OnboardingStepper
      steps={STEPS}
      current={0}
      pending={pending}
      onBack={() => undefined}
      onSignOut={() => void signOut()}
      onNext={submit}
    >
      <Field
        label='Name'
        error={error}
        hint={
          <>
            Address: console.autharie.cloud/
            <span className='font-mono'>{slug(name) || 'name'}</span>
          </>
        }
      >
        <Input
          aria-label='Name'
          autoComplete='off'
          spellCheck={false}
          autoFocus
          placeholder='Acme Research'
          aria-invalid={error ? true : undefined}
          value={name}
          onChange={(e) => {
            setName(e.target.value)
            setError(undefined)
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault()
              submit()
            }
          }}
        />
      </Field>
    </OnboardingStepper>
  )
}
