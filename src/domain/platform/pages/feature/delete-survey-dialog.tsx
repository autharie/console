import { useState } from 'react'

import { platformActions } from '@/api/platform.api'
import { peek } from '@/api/mock/shared.db'
import { Field } from '@/components/mockup'
import { DialogFrame, DialogText, closeDialog, runPick } from '@/components/mockup/layer'
import { Button } from '@/components/ui/button'
import { Segmented } from '@/components/ui/segmented'
import { Textarea } from '@/components/ui/textarea'

const REASONS = [
  'Project finished or test is over',
  'Too expensive',
  'A feature is missing',
  'Technical problems',
  'Moving to another solution',
  'Other',
]

const SCORES = [
  { value: '1', label: 'Not at all' },
  { value: '2', label: '' },
  { value: '3', label: 'Maybe' },
  { value: '4', label: '' },
  { value: '5', label: 'Definitely' },
]

export function DeleteSurveyDialog({ deployment: deploymentId }: { deployment: string }) {
  const deployment = peek.deployment(deploymentId)?.name ?? deploymentId
  const [reason, setReason] = useState('')
  const [better, setBetter] = useState('')
  const [score, setScore] = useState('')
  const [reasonError, setReasonError] = useState('')
  const [scoreError, setScoreError] = useState('')

  const submit = async () => {
    setReasonError(reason ? '' : 'Pick the main reason')
    setScoreError(score ? '' : 'Choose an answer')
    if (!reason || !score) return
    await platformActions.recordExitSurvey({
      deployment,
      reason,
      comment: better.trim(),
      score: Number(score),
    })
    closeDialog()
    runPick(`act:deldep:${deploymentId}`)
  }

  return (
    <DialogFrame
      title={`Before you delete ${deployment}`}
      footer={
        <>
          <Button variant='ghost' onClick={closeDialog}>
            Cancel
          </Button>
          <Button variant='danger' onClick={submit}>
            Delete deployment
          </Button>
        </>
      }
    >
      <DialogText>
        Three short questions. They help us improve, and we read every answer.
      </DialogText>
      <Field label='1. Why are you deleting this deployment?' error={reasonError || undefined}>
        <div role='radiogroup' aria-label='Reason' className='rounded-lg border border-border'>
          {REASONS.map((r) => (
            <label
              key={r}
              className='flex cursor-pointer items-center gap-3 border-b border-border px-4 py-3 last:border-b-0'
            >
              <input
                type='radio'
                name='exit-reason'
                value={r}
                checked={reason === r}
                onChange={() => {
                  setReason(r)
                  setReasonError('')
                }}
                className='size-4 accent-brand'
              />
              <span className='font-medium'>{r}</span>
            </label>
          ))}
        </div>
      </Field>
      <Field label='2. What could we have done better?'>
        <Textarea
          rows={3}
          value={better}
          onChange={(e) => setBetter(e.target.value)}
          placeholder='Optional, a sentence is enough'
        />
      </Field>
      <Field
        label='3. Would you use Autharie again for another project?'
        error={scoreError || undefined}
      >
        <Segmented
          value={score}
          onValueChange={(v) => {
            setScore(v)
            setScoreError('')
          }}
          aria-label='Would you use Autharie again'
          options={SCORES.map((s) => ({
            value: s.value,
            label: s.label ? (
              <>
                {s.value} <span className='ml-1 text-subtle'>{s.label}</span>
              </>
            ) : (
              s.value
            ),
          }))}
        />
      </Field>
    </DialogFrame>
  )
}
