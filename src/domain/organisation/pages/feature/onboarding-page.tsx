import { useState } from 'react'

import { useAddProfile } from '@/api/organisation.api'
import { Field } from '@/components/mockup'
import { Input } from '@/components/ui/input'
import { signOut } from '@/lib/auth'

import { ORG_QUESTIONS } from '../../data/org-fixtures'
import { toChoices } from '../../lib/choices'
import { slug } from '../../lib/org-math'
import { FormSelect } from '../ui/form-parts'
import { OnboardingStepper } from '../ui/onboarding-stepper'
import { useCreateOrganisation } from './use-create-organisation'

const STEPS = [
  {
    title: 'Name',
    description: 'An organisation groups deployments, members and billing. You become its owner.',
    questions: [],
  },
  {
    title: 'Your field',
    description: 'Tell us who you are and what you build, so we can set Autharie up for you.',
    questions: ['role', 'industry'],
  },
  {
    title: 'Your goal',
    description: 'What brings you to Autharie? Nothing is shared outside Autharie.',
    questions: ['why'],
  },
] as const

const questionOf = (key: string) => ORG_QUESTIONS.find((q) => q.key === key)

export function OnboardingPage() {
  const { create, pending } = useCreateOrganisation()
  const addProfile = useAddProfile()
  const [step, setStep] = useState(0)
  const [name, setName] = useState('')
  const [answers, setAnswers] = useState<Record<string, string>>({})
  const [errors, setErrors] = useState<Record<string, string>>({})

  const trimmed = name.trim()
  const questions = STEPS[step].questions

  const validate = () => {
    if (step === 0) {
      return trimmed ? {} : { name: 'Give the organisation a name' }
    }
    return Object.fromEntries(
      questions.filter((k) => !answers[k]).map((k) => [k, 'Choose an answer'])
    )
  }

  const next = () => {
    if (pending) return
    const found = validate()
    setErrors(found)
    if (Object.keys(found).length) return
    if (step < STEPS.length - 1) return setStep(step + 1)
    create(
      trimmed,
      () => undefined,
      () =>
        addProfile.mutate({
          organisation: trimmed,
          role: answers.role,
          industry: answers.industry,
          why: answers.why,
        })
    )
  }

  return (
    <OnboardingStepper
      steps={STEPS}
      current={step}
      pending={pending}
      onBack={() => setStep(Math.max(0, step - 1))}
      onSignOut={() => void signOut()}
      onNext={next}
    >
      {step === 0 ? (
        <Field
          label='Name'
          error={errors.name}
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
            aria-invalid={errors.name ? true : undefined}
            value={name}
            onChange={(e) => {
              setName(e.target.value)
              setErrors({})
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault()
                next()
              }
            }}
          />
        </Field>
      ) : (
        questions.map((key) => {
          const q = questionOf(key)
          if (!q) return null
          return (
            <FormSelect
              key={key}
              label={q.label}
              value={answers[key] ?? ''}
              choices={toChoices(q.options)}
              placeholder='Choose…'
              error={errors[key]}
              onValueChange={(v) => {
                setAnswers((c) => ({ ...c, [key]: v }))
                setErrors({})
              }}
            />
          )
        })
      )}
    </OnboardingStepper>
  )
}
